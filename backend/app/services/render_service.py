from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageColor, ImageDraw, ImageFont

from app.models.image_models import RenderResponse
from app.models.text_models import TextBlock
from app.services.storage_service import StorageService


class RenderService:
    def __init__(self, storage: StorageService) -> None:
        self.storage = storage

    def render(
        self, image_id: str, blocks: list[TextBlock], variant: str
    ) -> RenderResponse:
        metadata = self.storage.get_metadata(image_id)
        original_path = self.storage.original_path(image_id)
        output_path = self.storage.output_path(image_id, variant)

        with Image.open(original_path) as image:
            canvas = image.convert("RGBA")

        for block in blocks:
            if block.originalText or block.deleted:
                self._erase_block(canvas, block)
            if not block.deleted and block.editedText:
                self._draw_text(canvas, block)

        canvas.convert("RGBA").save(output_path, format="PNG")
        self.storage.save_blocks(
            image_id, [block.model_dump(mode="json") for block in blocks], variant
        )
        return RenderResponse(
            imageId=image_id,
            variant=variant,
            url=f"/api/image/{image_id}/{variant}",
            width=metadata.width,
            height=metadata.height,
        )

    def _erase_block(self, canvas: Image.Image, block: TextBlock) -> None:
        bounds = self._bounds(block)
        x1, y1, x2, y2 = bounds
        sample = self._sample_background(canvas, bounds)
        draw = ImageDraw.Draw(canvas)
        draw.rectangle([x1, y1, x2, y2], fill=sample)

    def _draw_text(self, canvas: Image.Image, block: TextBlock) -> None:
        x1, y1, _, _ = self._bounds(block)
        font = self._load_font(block)
        draw = ImageDraw.Draw(canvas)
        try:
            color = ImageColor.getrgb(block.style.color)
        except ValueError:
            color = (31, 31, 31)
        draw.text(
            (x1 + block.style.offsetX, y1 + block.style.offsetY),
            block.editedText,
            fill=color + (255,),
            font=font,
        )

    @staticmethod
    def _bounds(block: TextBlock) -> tuple[int, int, int, int]:
        xs = [point[0] for point in block.box]
        ys = [point[1] for point in block.box]
        return (
            max(0, int(min(xs))),
            max(0, int(min(ys))),
            max(0, int(max(xs))),
            max(0, int(max(ys))),
        )

    @staticmethod
    def _sample_background(
        canvas: Image.Image, bounds: tuple[int, int, int, int]
    ) -> tuple[int, int, int, int]:
        x1, y1, x2, y2 = bounds
        samples: list[tuple[int, int, int, int]] = []
        points = [
            (max(0, x1 - 1), y1),
            (min(canvas.width - 1, x2 + 1), y1),
            (x1, max(0, y1 - 1)),
            (x1, min(canvas.height - 1, y2 + 1)),
        ]
        for point in points:
            samples.append(canvas.getpixel(point))
        channels = tuple(
            int(sum(sample[index] for sample in samples) / len(samples))
            for index in range(4)
        )
        return channels

    @staticmethod
    def _load_font(block: TextBlock) -> ImageFont.ImageFont:
        size = max(1, int(block.style.fontSize))
        candidates = RenderService._font_candidates(block.style.bold)
        for candidate in candidates:
            try:
                if Path(candidate).exists() or len(Path(candidate).parts) == 1:
                    return ImageFont.truetype(candidate, size=size)
            except OSError:
                continue
        return ImageFont.load_default()

    @staticmethod
    def _font_candidates(bold: bool) -> list[str]:
        windows_fonts = Path("C:/Windows/Fonts")
        cjk_candidates = [
            windows_fonts / ("msyhbd.ttc" if bold else "msyh.ttc"),
            windows_fonts / "simhei.ttf",
            windows_fonts / "simsun.ttc",
            windows_fonts / "simfang.ttf",
            windows_fonts / "simkai.ttf",
        ]
        general_candidates = [
            "arialbd.ttf" if bold else "arial.ttf",
            "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",
        ]
        return [str(candidate) for candidate in cjk_candidates] + general_candidates
