## Overview

Build a local two-process MVP: a FastAPI backend at port 8000 and a Vite React frontend at port 5173. The backend owns persistence, OCR, image rendering, and image serving. The frontend owns upload orchestration, canvas interaction, editing state, preview requests, and export download.

## Backend Design

- `app/main.py` creates the FastAPI app, configures CORS, and mounts routers.
- API routers expose:
  - `POST /api/upload`
  - `POST /api/ocr/{image_id}`
  - `POST /api/preview/{image_id}`
  - `POST /api/export/{image_id}`
  - `GET /api/image/{image_id}/{variant}`
- Pydantic models define `ImageInfo`, `TextStyle`, `TextBlock`, `OcrResponse`, `RenderRequest`, and `RenderResponse`.
- `StorageService` writes original files and JSON metadata under `backend/app/storage/`.
- `OcrService` lazily attempts PaddleOCR. If unavailable, it returns deterministic fallback blocks suitable for local development and tests.
- `RenderService` opens the original image with Pillow, creates a mask for edited blocks, uses OpenCV inpainting when available, draws edited text with Pillow, and writes preview/export PNG files without changing dimensions.

## Frontend Design

- Vite React TypeScript app with Vitest and Testing Library.
- `imageApi.ts` wraps backend calls and keeps endpoint contracts centralized.
- `EditorPage` manages image state, selected block, history, realtime preview URLs, and async status.
- `EditorCanvas` uses `react-konva` for scaled image display, block selection, and draggable text overlays while storing coordinates in original image space.
- `TextEditorPanel` edits content, size, color, bold flag, and numeric position controls.
- `Toolbar` exposes upload, OCR rerun, preview generation, export, undo, and redo.
- The main workspace displays two panes by default: the original image with editable overlays and a generated realtime preview image for direct visual comparison.

## Testing Strategy

- Backend TDD:
  - Upload endpoint preserves image dimensions.
  - OCR endpoint returns valid response shape with fallback.
  - Preview/export endpoints emit PNGs with original dimensions.
  - Unknown image and missing variant paths return proper errors.
- Frontend TDD:
  - API client builds correct requests.
  - Editor panel mutates selected block properties.
  - Editor page renders upload/toolbar/canvas workflow states.
  - Preview/export controls call API with current edit state.

## Tradeoffs

- PaddleOCR is optional for the first runnable baseline because it is heavy and may be unavailable on local machines. The fallback keeps the app testable while preserving the service boundary for real OCR.
- Rendering uses available system fonts initially. Exact font matching is deferred, but manual size/color/bold adjustments are included.
- Local filesystem storage is intentionally simple but isolated behind a service so future object storage can replace it.
