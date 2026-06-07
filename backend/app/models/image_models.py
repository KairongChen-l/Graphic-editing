from __future__ import annotations

from pydantic import BaseModel, ConfigDict

from app.models.text_models import TextBlock


class ImageInfo(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    imageId: str
    width: int
    height: int
    format: str
    originalUrl: str


class RenderRequest(BaseModel):
    blocks: list[TextBlock]


class RenderResponse(BaseModel):
    imageId: str
    variant: str
    url: str
    width: int
    height: int
