from __future__ import annotations

from app.models.text_models import OcrResponse, TextBlock, TextStyle
from app.services.style_analyzer import StyleAnalyzer
from app.services.storage_service import StorageService


class OcrService:
    def __init__(self, storage: StorageService, *, enable_paddle: bool = True) -> None:
        self.storage = storage
        self.style_analyzer = StyleAnalyzer()
        self._rapid_ocr = None
        self._paddle_ocr = None

        try:
            from rapidocr_onnxruntime import RapidOCR

            self._rapid_ocr = RapidOCR()
        except Exception:
            self._rapid_ocr = None

        if enable_paddle and self._rapid_ocr is None:
            try:
                from paddleocr import PaddleOCR  # type: ignore

                self._paddle_ocr = PaddleOCR(use_angle_cls=True, lang="ch", show_log=False)
            except Exception:
                self._paddle_ocr = None

    def detect(self, image_id: str) -> OcrResponse:
        path = self.storage.original_path(image_id)
        if self._rapid_ocr is not None:
            blocks = self._detect_with_rapid(str(path))
        elif self._paddle_ocr is not None:
            blocks = self._detect_with_paddle(str(path))
        else:
            blocks = self._fallback_blocks(image_id)

        blocks = [self._with_analyzed_style(path, block) for block in blocks]
        self.storage.save_ocr(image_id, [block.model_dump(mode="json") for block in blocks])
        return OcrResponse(imageId=image_id, blocks=blocks)

    def _with_analyzed_style(self, image_path, block: TextBlock) -> TextBlock:
        try:
            style = self.style_analyzer.analyze(image_path, block)
        except Exception:
            return block
        return block.model_copy(update={"style": style})

    def _detect_with_rapid(self, path: str) -> list[TextBlock]:
        try:
            result, _ = self._rapid_ocr(path)
        except Exception:
            result = None

        blocks: list[TextBlock] = []
        for index, item in enumerate(result or []):
            box, text, confidence = item
            blocks.append(self._build_block(index, box, text, confidence))
        return blocks

    def _detect_with_paddle(self, path: str) -> list[TextBlock]:
        try:
            result = self._paddle_ocr.ocr(path, cls=True)
        except Exception:
            result = None

        blocks: list[TextBlock] = []
        for index, line in enumerate(result[0] if result else []):
            box, text_info = line
            text, confidence = text_info
            blocks.append(self._build_block(index, box, text, confidence))
        return blocks

    @staticmethod
    def _build_block(index: int, box: list[list[float]], text: str, confidence: float | str) -> TextBlock:
        ys = [float(point[1]) for point in box]
        font_size = max(12, max(ys) - min(ys))
        try:
            parsed_confidence = float(confidence)
        except (TypeError, ValueError):
            parsed_confidence = 0.0

        return TextBlock(
            id=f"text_{index + 1:03d}",
            originalText=str(text),
            editedText=str(text),
            box=[(float(point[0]), float(point[1])) for point in box],
            confidence=max(0.0, min(1.0, parsed_confidence)),
            style=TextStyle(
                fontSize=font_size,
                color="#1f1f1f",
                bold=False,
                fontFamily="auto",
                rotation=0,
                lineHeight=1.2,
            ),
        )

    def _fallback_blocks(self, image_id: str) -> list[TextBlock]:
        metadata = self.storage.get_metadata(image_id)
        width = metadata.width
        height = metadata.height
        box_width = max(40, min(width - 2, int(width * 0.45)))
        box_height = max(18, min(height - 2, int(height * 0.2)))
        x = max(1, int(width * 0.08))
        y = max(1, int(height * 0.12))
        if x + box_width >= width:
            x = max(0, width - box_width - 1)
        if y + box_height >= height:
            y = max(0, height - box_height - 1)

        return [
            TextBlock(
                id="text_001",
                originalText="Sample Text",
                editedText="Sample Text",
                box=[
                    (float(x), float(y)),
                    (float(x + box_width), float(y)),
                    (float(x + box_width), float(y + box_height)),
                    (float(x), float(y + box_height)),
                ],
                confidence=0.0,
                style=TextStyle(
                    fontSize=max(12, int(box_height * 0.75)),
                    color="#1f1f1f",
                    bold=False,
                    fontFamily="auto",
                    rotation=0,
                    lineHeight=1.2,
                ),
            )
        ]
