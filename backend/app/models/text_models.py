from __future__ import annotations

from pydantic import BaseModel, Field

Point = tuple[float, float]


class TextStyle(BaseModel):
    fontSize: float = Field(gt=0)
    color: str
    bold: bool = False
    fontFamily: str = "auto"
    rotation: float = 0
    lineHeight: float = 1.2
    offsetX: float = 0
    offsetY: float = 0


class TextBlock(BaseModel):
    id: str
    originalText: str
    editedText: str
    box: list[Point] = Field(min_length=4)
    confidence: float = Field(ge=0, le=1)
    style: TextStyle
    deleted: bool = False


class OcrResponse(BaseModel):
    imageId: str
    blocks: list[TextBlock]
