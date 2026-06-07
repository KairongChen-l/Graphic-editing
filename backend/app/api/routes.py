from __future__ import annotations

from fastapi import APIRouter, File, HTTPException, Request, UploadFile, status
from fastapi.responses import FileResponse

from app.models.image_models import ImageInfo, RenderRequest, RenderResponse
from app.models.text_models import OcrResponse
from app.services.storage_service import MissingImageError, UnsupportedImageError

router = APIRouter()


@router.post("/upload", response_model=ImageInfo, status_code=status.HTTP_201_CREATED)
async def upload_image(request: Request, file: UploadFile = File(...)) -> ImageInfo:
    try:
        return await request.app.state.storage.save_upload(file)
    except UnsupportedImageError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/ocr/{image_id}", response_model=OcrResponse)
def run_ocr(request: Request, image_id: str) -> OcrResponse:
    try:
        return request.app.state.ocr.detect(image_id)
    except MissingImageError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/preview/{image_id}", response_model=RenderResponse)
def generate_preview(
    request: Request, image_id: str, payload: RenderRequest
) -> RenderResponse:
    try:
        return request.app.state.render.render(image_id, payload.blocks, "preview")
    except MissingImageError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/export/{image_id}", response_model=RenderResponse)
def export_png(request: Request, image_id: str, payload: RenderRequest) -> RenderResponse:
    try:
        return request.app.state.render.render(image_id, payload.blocks, "export")
    except MissingImageError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/image/{image_id}/{variant}")
def get_image(request: Request, image_id: str, variant: str) -> FileResponse:
    try:
        path = request.app.state.storage.variant_path(image_id, variant)
    except MissingImageError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    media_type = "image/png"
    if variant == "original":
        metadata = request.app.state.storage.get_metadata(image_id)
        media_type = "image/jpeg" if metadata.format == "jpeg" else "image/png"
    return FileResponse(path, media_type=media_type)
