from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image
from rapidocr_onnxruntime import RapidOCR


image_path = Path(sys.argv[1])
left = int(sys.argv[2])
top = int(sys.argv[3])
right = int(sys.argv[4])
bottom = int(sys.argv[5])

crop_path = image_path.with_name(f"{image_path.stem}-crop.png")
with Image.open(image_path) as image:
    image.crop((left, top, right, bottom)).save(crop_path)

ocr = RapidOCR()
result, _ = ocr(str(crop_path))
print("\n".join(item[1] for item in (result or [])))
