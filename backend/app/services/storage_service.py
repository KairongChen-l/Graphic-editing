from __future__ import annotations

import json
import shutil
import uuid
from pathlib import Path

from fastapi import UploadFile
from PIL import Image, UnidentifiedImageError

from app.models.image_models import ImageInfo


class UnsupportedImageError(ValueError):
    pass


class MissingImageError(FileNotFoundError):
    pass


class StorageService:
    def __init__(self, root: Path) -> None:
        self.root = root
        self.originals = root / "originals"
        self.previews = root / "previews"
        self.exports = root / "exports"
        self.metadata = root / "metadata"
        self.ocr = root / "ocr"
        self.state = root / "state"
        for directory in (
            self.originals,
            self.previews,
            self.exports,
            self.metadata,
            self.ocr,
            self.state,
        ):
            directory.mkdir(parents=True, exist_ok=True)

    async def save_upload(self, file: UploadFile) -> ImageInfo:
        suffix = Path(file.filename or "").suffix.lower()
        raw_extension = suffix.lstrip(".")
        if raw_extension == "jpg":
            raw_extension = "jpeg"
        if raw_extension not in {"png", "jpeg"}:
            raise UnsupportedImageError("Only PNG and JPEG images are supported")

        image_id = f"img_{uuid.uuid4().hex}"
        original_path = self.originals / f"{image_id}.{raw_extension}"
        with original_path.open("wb") as handle:
            shutil.copyfileobj(file.file, handle)

        try:
            with Image.open(original_path) as image:
                image.verify()
            with Image.open(original_path) as image:
                width, height = image.size
                detected_format = (image.format or raw_extension).lower()
        except UnidentifiedImageError as exc:
            original_path.unlink(missing_ok=True)
            raise UnsupportedImageError("Uploaded file is not a valid image") from exc

        if detected_format == "jpg":
            detected_format = "jpeg"
        if detected_format not in {"png", "jpeg"}:
            original_path.unlink(missing_ok=True)
            raise UnsupportedImageError("Only PNG and JPEG images are supported")

        if original_path.suffix.lstrip(".") != detected_format:
            corrected_path = self.originals / f"{image_id}.{detected_format}"
            original_path.rename(corrected_path)
            original_path = corrected_path

        info = ImageInfo(
            imageId=image_id,
            width=width,
            height=height,
            format=detected_format,
            originalUrl=f"/api/image/{image_id}/original",
        )
        self._write_json(self.metadata / f"{image_id}.json", info.model_dump())
        return info

    def get_metadata(self, image_id: str) -> ImageInfo:
        path = self.metadata / f"{image_id}.json"
        if not path.exists():
            raise MissingImageError(f"Image {image_id} was not found")
        return ImageInfo.model_validate_json(path.read_text(encoding="utf-8"))

    def original_path(self, image_id: str) -> Path:
        metadata = self.get_metadata(image_id)
        path = self.originals / f"{image_id}.{metadata.format}"
        if not path.exists():
            raise MissingImageError(f"Original image {image_id} was not found")
        return path

    def variant_path(self, image_id: str, variant: str) -> Path:
        if variant == "original":
            return self.original_path(image_id)
        if variant == "preview":
            path = self.previews / f"{image_id}.png"
        elif variant == "export":
            path = self.exports / f"{image_id}.png"
        else:
            raise MissingImageError(f"Variant {variant} is not supported")
        if not path.exists():
            raise MissingImageError(f"Variant {variant} for {image_id} was not found")
        return path

    def output_path(self, image_id: str, variant: str) -> Path:
        if variant == "preview":
            return self.previews / f"{image_id}.png"
        if variant == "export":
            return self.exports / f"{image_id}.png"
        raise ValueError(f"Unsupported render variant: {variant}")

    def save_blocks(self, image_id: str, blocks: list[dict], variant: str) -> None:
        self._write_json(self.state / f"{image_id}-{variant}.json", {"blocks": blocks})

    def save_ocr(self, image_id: str, blocks: list[dict]) -> None:
        self._write_json(self.ocr / f"{image_id}.json", {"blocks": blocks})

    @staticmethod
    def _write_json(path: Path, data: dict) -> None:
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
