from __future__ import annotations

from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import create_app


@pytest.fixture()
def client(tmp_path: Path) -> TestClient:
    app = create_app(storage_root=tmp_path / "storage", enable_paddle=False)
    return TestClient(app)


def make_image_bytes(
    *,
    size: tuple[int, int] = (123, 77),
    image_format: str = "PNG",
    color: tuple[int, int, int] = (240, 242, 245),
) -> bytes:
    image = Image.new("RGB", size, color)
    buffer = BytesIO()
    image.save(buffer, format=image_format)
    return buffer.getvalue()


def upload_image(
    client: TestClient,
    *,
    size: tuple[int, int] = (123, 77),
    image_format: str = "PNG",
) -> dict:
    extension = "jpg" if image_format.upper() == "JPEG" else image_format.lower()
    response = client.post(
        "/api/upload",
        files={
            "file": (
                f"sample.{extension}",
                make_image_bytes(size=size, image_format=image_format),
                f"image/{extension}",
            )
        },
    )
    assert response.status_code == 201
    return response.json()
