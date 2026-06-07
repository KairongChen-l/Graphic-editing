## Why

The project needs a local MVP that turns the existing requirements into a working OCR-driven image text editor. This change establishes a testable baseline for upload, OCR text box inspection, manual text edits, preview generation, and PNG export while preserving original image dimensions.

## What Changes

- Add a FastAPI backend with image upload, image retrieval, OCR, preview, and export endpoints.
- Add local filesystem storage for originals, previews, exports, OCR results, and edit state.
- Add image processing services that preserve the original file, inpaint edited text regions, redraw edited text, and export PNG at the original dimensions.
- Add a React/Vite/TypeScript frontend editor with toolbar, side-by-side original editing and realtime preview panes, selectable text boxes, editable text properties, undo/redo, and export controls.
- Add automated backend and frontend tests covering API contracts, image-dimension preservation, edit state updates, and UI behavior.

## Capabilities

### New Capabilities

- `image-ingestion`: Upload and serve local PNG/JPG images without changing original dimensions.
- `ocr-text-detection`: Produce OCR text blocks with editable text, polygon boxes, confidence, and inferred style data.
- `visual-text-editor`: Display an editor UI where users can select OCR text boxes and manually adjust text content, font size, color, weight, and position.
- `image-render-export`: Generate preview and exported PNG images from original images plus edited text blocks while preserving output dimensions.

### Modified Capabilities

None.

## Impact

- Adds `backend/` Python FastAPI application, services, models, tests, and local storage folders.
- Adds `frontend/` Vite React TypeScript application, API client, editor components, types, tests, and styling.
- Adds runtime dependencies for FastAPI, Pillow, NumPy, OpenCV, optional PaddleOCR, React, Konva, and test tooling.
- Defines the first local-only architecture while keeping API and service boundaries compatible with future async OCR workers and remote storage.
