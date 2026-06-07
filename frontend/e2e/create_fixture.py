from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def font(size: int) -> ImageFont.ImageFont:
    for name in ("arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


target = Path(sys.argv[1])
target.parent.mkdir(parents=True, exist_ok=True)

image = Image.new("RGB", (720, 360), "#f8fafc")
draw = ImageDraw.Draw(image)

draw.rectangle((32, 28, 688, 332), fill="#ffffff", outline="#cbd5e1", width=2)
draw.text((70, 74), "ABC123 Hello", fill="#111827", font=font(42))
draw.text((70, 150), "Price 199", fill="#0f766e", font=font(38))
draw.text((70, 224), "DOC-2026", fill="#b91c1c", font=font(36))

image.save(target, format="PNG")
