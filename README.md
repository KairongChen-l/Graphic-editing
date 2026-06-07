# Graphic Editing

OCR-assisted image text editing workbench. The app lets a user upload a PNG/JPEG image, detect text regions, edit recognized text directly on the image, compare the original and modified result, generate a backend-rendered preview, and export a PNG.

## Features

- Three-pane editor: original image, editable workbench, and final preview.
- OCR text detection with editable text boxes.
- Inline text editing on top of the source image.
- Manual text block creation for missed OCR regions.
- Delete, move, resize, recolor, resize font, and toggle bold for text blocks.
- Realtime backend preview after edits.
- Explicit preview generation and PNG export.
- Undo/redo for text-editing state.
- Product acceptance coverage with unit, API, and Playwright end-to-end tests.

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Konva, Vitest, Playwright.
- Backend: FastAPI, Pillow, OpenCV, RapidOCR ONNX Runtime.
- Workflow: OpenSpec change tracking under `openspec/`.

## Repository Layout

```text
backend/                 FastAPI API, OCR, storage, and render services
frontend/                React/Vite editor application
frontend/e2e/            Playwright browser acceptance tests
openspec/                Product/change specifications
PROJECT_REQUIREMENTS.md  Original project requirements
```

## Prerequisites

- Python 3.11+
- Node.js 20+
- npm
- A Chromium/Chrome browser for Playwright E2E tests

## Backend Setup

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir backend
```

Backend API docs are available at:

```text
http://127.0.0.1:8000/docs
```

## Frontend Setup

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open the app at:

```text
http://127.0.0.1:5173/
```

## Validation

Run backend tests:

```powershell
.\.venv\Scripts\python.exe -m pytest .\backend
```

Run frontend unit tests:

```powershell
cd frontend
npm test
```

Run production build:

```powershell
cd frontend
npm run build
```

Run browser end-to-end tests:

```powershell
cd frontend
npm run e2e
```

Validate OpenSpec changes:

```powershell
openspec validate image-text-editor-mvp
openspec validate direct-inline-image-text-editing
openspec validate three-pane-workbench-text-editing
```

## Current Product Status

The MVP is suitable for product review and internal testing. It covers the main user workflow from upload to OCR, image text editing, realtime preview, undo/redo, and PNG export.

Known product limitation: font matching is approximate. The renderer uses detected style hints, color sampling, and local font fallback, but it does not yet perform full font identification or perceptual image-diff scoring across a broad image corpus.

## Git Hygiene

Only source, tests, specs, and lockfiles should be committed. Generated files are ignored, including:

- `frontend/dist/`
- `frontend/playwright-report/`
- `frontend/test-results/`
- `frontend/e2e/artifacts/`
- `backend/app/storage/**`
- `.venv/`
- `node_modules/`
