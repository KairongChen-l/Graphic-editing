from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

from app.models.text_models import TextBlock, TextStyle


class StyleAnalyzer:
    def analyze(self, image_path: Path, block: TextBlock) -> TextStyle:
        with Image.open(image_path) as image:
            rgb = image.convert("RGB")
            crop, offset = self._crop_block(rgb, block)

        if crop.width < 2 or crop.height < 2:
            return block.style

        pixels = np.asarray(crop).astype(np.int16)
        mask = self._foreground_mask(pixels)
        foreground = pixels[mask]

        if foreground.size == 0:
            return block.style

        ys, xs = np.where(mask)
        text_height = max(1, int(ys.max() - ys.min() + 1))
        font_size = max(8, min(block.style.fontSize * 1.35, text_height * 1.18))
        color = self._hex_color(np.median(foreground, axis=0))
        bold = self._estimate_bold(mask)
        x1, y1, x2, y2 = self._bounds(block)
        left_pad = max(0, int(xs.min()) - 1)
        top_pad = max(0, int(ys.min()) - 1)

        return TextStyle(
            fontSize=round(float(font_size), 2),
            color=color,
            bold=bold,
            fontFamily="auto",
            rotation=block.style.rotation,
            lineHeight=block.style.lineHeight,
            offsetX=float(left_pad + offset[0] - x1),
            offsetY=float(top_pad + offset[1] - y1),
        )

    @staticmethod
    def _crop_block(image: Image.Image, block: TextBlock) -> tuple[Image.Image, tuple[int, int]]:
        x1, y1, x2, y2 = StyleAnalyzer._bounds(block)
        pad_x = max(2, int((x2 - x1) * 0.08))
        pad_y = max(2, int((y2 - y1) * 0.2))
        left = max(0, x1 - pad_x)
        top = max(0, y1 - pad_y)
        right = min(image.width, x2 + pad_x)
        bottom = min(image.height, y2 + pad_y)
        return image.crop((left, top, right, bottom)), (left, top)

    @staticmethod
    def _foreground_mask(pixels: np.ndarray) -> np.ndarray:
        luminance = (
            pixels[:, :, 0] * 0.299 + pixels[:, :, 1] * 0.587 + pixels[:, :, 2] * 0.114
        )
        border = np.concatenate(
            [
                pixels[0, :, :],
                pixels[-1, :, :],
                pixels[:, 0, :],
                pixels[:, -1, :],
            ],
            axis=0,
        )
        background = np.median(border, axis=0)
        distance = np.linalg.norm(pixels - background, axis=2)
        contrast = np.abs(luminance - np.median(luminance))
        mask = (distance > 28) | (contrast > 38)

        # Filter isolated noise.
        neighbors = (
            mask.astype(np.uint8)
            + np.roll(mask, 1, axis=0).astype(np.uint8)
            + np.roll(mask, -1, axis=0).astype(np.uint8)
            + np.roll(mask, 1, axis=1).astype(np.uint8)
            + np.roll(mask, -1, axis=1).astype(np.uint8)
        )
        return mask & (neighbors >= 2)

    @staticmethod
    def _estimate_bold(mask: np.ndarray) -> bool:
        if mask.size == 0:
            return False
        column_density = mask.mean(axis=0)
        active_columns = column_density[column_density > 0]
        if active_columns.size == 0:
            return False
        return float(np.median(active_columns)) > 0.32

    @staticmethod
    def _hex_color(color: np.ndarray) -> str:
        rgb = [max(0, min(255, int(round(channel)))) for channel in color[:3]]
        return "#" + "".join(f"{channel:02x}" for channel in rgb)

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
