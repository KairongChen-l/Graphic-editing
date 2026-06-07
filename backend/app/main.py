from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.services.ocr_service import OcrService
from app.services.render_service import RenderService
from app.services.storage_service import StorageService


def create_app(
    *,
    storage_root: Path | None = None,
    enable_paddle: bool = True,
) -> FastAPI:
    app = FastAPI(title="Graphic Editing API")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    root = storage_root or Path(__file__).resolve().parent / "storage"
    storage = StorageService(root)
    app.state.storage = storage
    app.state.ocr = OcrService(storage, enable_paddle=enable_paddle)
    app.state.render = RenderService(storage)

    app.include_router(router, prefix="/api")
    return app


app = create_app()
