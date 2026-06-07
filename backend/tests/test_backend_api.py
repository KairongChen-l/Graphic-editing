from __future__ import annotations

from io import BytesIO

from PIL import Image
from PIL import ImageDraw
from PIL import ImageFont

from .conftest import make_image_bytes, upload_image


def read_response_image_size(response) -> tuple[int, int]:
    with Image.open(BytesIO(response.content)) as image:
        return image.size


def editable_block(text: str = "Original") -> dict:
    return {
        "id": "text_001",
        "originalText": "Original",
        "editedText": text,
        "box": [[20, 20], [120, 20], [120, 60], [20, 60]],
        "confidence": 0.99,
        "style": {
            "fontSize": 24,
            "color": "#111111",
            "bold": False,
            "fontFamily": "auto",
            "rotation": 0,
            "lineHeight": 1.2,
        },
    }


def test_render_font_supports_chinese_glyphs():
    from app.models.text_models import TextBlock, TextStyle
    from app.services.render_service import RenderService

    block = TextBlock(
        id="text_001",
        originalText="",
        editedText="154.34\u5143(20.00\u7f8e\u5143)",
        box=[(20, 20), (560, 20), (560, 90), (20, 90)],
        confidence=1,
        style=TextStyle(
            fontSize=40,
            color="#111111",
            bold=False,
            fontFamily="auto",
            rotation=0,
            lineHeight=1.2,
        ),
    )

    font = RenderService._load_font(block)

    assert isinstance(font, ImageFont.FreeTypeFont)
    assert font.getlength("\u5143") > 0


def test_style_analyzer_extracts_text_color_and_size(tmp_path):
    from app.models.text_models import TextBlock, TextStyle
    from app.services.style_analyzer import StyleAnalyzer

    image_path = tmp_path / "style.png"
    image = Image.new("RGB", (320, 120), "white")
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 32)
    draw.text((30, 35), "Price 199", fill="#0f766e", font=font)
    image.save(image_path)

    block = TextBlock(
        id="text_001",
        originalText="Price 199",
        editedText="Price 199",
        box=[(28, 32), (190, 32), (190, 78), (28, 78)],
        confidence=0.9,
        style=TextStyle(fontSize=20, color="#111111"),
    )

    style = StyleAnalyzer().analyze(image_path, block)

    color = tuple(int(style.color[index : index + 2], 16) for index in (1, 3, 5))
    assert color[1] > color[0]
    assert color[1] > color[2]
    assert style.fontSize >= 24
    assert style.offsetX >= 0
    assert style.offsetY >= 0


def test_upload_png_preserves_dimensions(client):
    response = client.post(
        "/api/upload",
        files={
            "file": (
                "sample.png",
                make_image_bytes(size=(320, 180), image_format="PNG"),
                "image/png",
            )
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["width"] == 320
    assert body["height"] == 180
    assert body["format"] == "png"
    assert body["originalUrl"] == f"/api/image/{body['imageId']}/original"


def test_upload_jpeg_preserves_dimensions(client):
    response = client.post(
        "/api/upload",
        files={
            "file": (
                "sample.jpg",
                make_image_bytes(size=(211, 109), image_format="JPEG"),
                "image/jpeg",
            )
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["width"] == 211
    assert body["height"] == 109
    assert body["format"] == "jpeg"


def test_upload_rejects_unsupported_file(client):
    response = client.post(
        "/api/upload",
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )

    assert response.status_code == 400


def test_ocr_returns_valid_text_block_list(client):
    upload = upload_image(client, size=(200, 100), image_format="PNG")

    response = client.post(f"/api/ocr/{upload['imageId']}")

    assert response.status_code == 200
    body = response.json()
    assert body["imageId"] == upload["imageId"]
    assert isinstance(body["blocks"], list)
    for block in body["blocks"]:
        assert block["id"]
        assert block["originalText"] == block["editedText"]
        assert len(block["box"]) == 4
        assert 0 <= block["confidence"] <= 1
        assert block["style"]["fontSize"] > 0
        assert block["style"]["color"].startswith("#")


def test_ocr_detects_text_in_image(client):
    image = Image.new("RGB", (420, 160), "white")
    draw = ImageDraw.Draw(image)
    draw.text((30, 50), "ABC123 Hello", fill="black")
    buffer = BytesIO()
    image.save(buffer, format="PNG")

    response = client.post(
        "/api/upload",
        files={"file": ("text.png", buffer.getvalue(), "image/png")},
    )
    image_id = response.json()["imageId"]

    ocr_response = client.post(f"/api/ocr/{image_id}")

    assert ocr_response.status_code == 200
    blocks = ocr_response.json()["blocks"]
    assert blocks
    assert any("ABC123" in block["originalText"] for block in blocks)


def test_original_image_variant_can_be_retrieved(client):
    upload = upload_image(client, size=(160, 90), image_format="PNG")

    response = client.get(f"/api/image/{upload['imageId']}/original")

    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    assert read_response_image_size(response) == (160, 90)


def test_missing_image_variant_returns_not_found(client):
    upload = upload_image(client, image_format="PNG")

    response = client.get(f"/api/image/{upload['imageId']}/preview")

    assert response.status_code == 404


def test_unknown_image_operations_return_not_found(client):
    image_id = "img_missing"

    ocr_response = client.post(f"/api/ocr/{image_id}")
    preview_response = client.post(f"/api/preview/{image_id}", json={"blocks": []})
    export_response = client.post(f"/api/export/{image_id}", json={"blocks": []})
    image_response = client.get(f"/api/image/{image_id}/original")

    assert ocr_response.status_code == 404
    assert preview_response.status_code == 404
    assert export_response.status_code == 404
    assert image_response.status_code == 404


def test_unsupported_image_variant_returns_not_found(client):
    upload = upload_image(client, image_format="PNG")

    response = client.get(f"/api/image/{upload['imageId']}/thumbnail")

    assert response.status_code == 404


def test_preview_png_preserves_original_dimensions(client):
    upload = upload_image(client, size=(257, 131), image_format="JPEG")
    blocks = [editable_block("Edited")]

    response = client.post(f"/api/preview/{upload['imageId']}", json={"blocks": blocks})

    assert response.status_code == 200
    body = response.json()
    assert body["imageId"] == upload["imageId"]
    assert body["variant"] == "preview"
    assert body["url"] == f"/api/image/{upload['imageId']}/preview"
    assert body["width"] == 257
    assert body["height"] == 131

    image_response = client.get(body["url"])
    assert image_response.status_code == 200
    assert image_response.headers["content-type"] == "image/png"
    assert read_response_image_size(image_response) == (257, 131)


def test_preview_accepts_deleted_text_blocks(client):
    upload = upload_image(client, size=(220, 120), image_format="PNG")
    blocks = [{**editable_block(""), "deleted": True}]

    response = client.post(f"/api/preview/{upload['imageId']}", json={"blocks": blocks})

    assert response.status_code == 200
    image_response = client.get(response.json()["url"])
    assert image_response.status_code == 200
    assert read_response_image_size(image_response) == (220, 120)


def test_export_png_preserves_original_dimensions(client):
    upload = upload_image(client, size=(333, 144), image_format="PNG")
    blocks = [editable_block("Exported")]

    response = client.post(f"/api/export/{upload['imageId']}", json={"blocks": blocks})

    assert response.status_code == 200
    body = response.json()
    assert body["imageId"] == upload["imageId"]
    assert body["variant"] == "export"
    assert body["url"] == f"/api/image/{upload['imageId']}/export"
    assert body["width"] == 333
    assert body["height"] == 144

    image_response = client.get(body["url"])
    assert image_response.status_code == 200
    assert image_response.headers["content-type"] == "image/png"
    assert read_response_image_size(image_response) == (333, 144)


def test_exported_png_can_be_retrieved_and_reflects_edit(client):
    image = Image.new("RGB", (260, 100), "white")
    draw = ImageDraw.Draw(image)
    draw.text((20, 20), "Original", fill="#111111")
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    response = client.post(
        "/api/upload",
        files={"file": ("sample.png", buffer.getvalue(), "image/png")},
    )
    image_id = response.json()["imageId"]

    export_response = client.post(
        f"/api/export/{image_id}",
        json={"blocks": [editable_block("Changed")]},
    )
    image_response = client.get(export_response.json()["url"])

    assert image_response.status_code == 200
    assert image_response.headers["content-type"] == "image/png"
    assert image_response.content != buffer.getvalue()


def test_preview_and_export_do_not_modify_original_variant(client):
    original_bytes = make_image_bytes(size=(140, 70), image_format="PNG")
    response = client.post(
        "/api/upload",
        files={"file": ("sample.png", original_bytes, "image/png")},
    )
    image_id = response.json()["imageId"]
    blocks = [editable_block("Changed")]

    client.post(f"/api/preview/{image_id}", json={"blocks": blocks})
    client.post(f"/api/export/{image_id}", json={"blocks": blocks})
    original_response = client.get(f"/api/image/{image_id}/original")

    assert original_response.content == original_bytes
