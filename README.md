# Graphic Editing MVP

Local OCR-driven image text editing tool based on `PROJECT_REQUIREMENTS.md`.

## Scope

- React/Vite frontend for image upload, OCR overlays, manual text edits, preview, and PNG export.
- FastAPI backend for upload, OCR, preview rendering, export rendering, and local image serving.
- OpenSpec change tracking lives in `openspec/changes/image-text-editor-mvp`.

## Expected Local Ports

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`

## Development Flow

1. Read `PROJECT_REQUIREMENTS.md`.
2. Use OpenSpec artifacts under `openspec/changes/image-text-editor-mvp`.
3. Add or update tests before implementation changes.
4. Run affected tests after each implementation slice.
5. Review for image integrity, API contract stability, coordinate mapping, and UX regressions before considering work done.

## Validation

```powershell
openspec validate image-text-editor-mvp
```

Backend and frontend commands are documented in their respective project folders once scaffolding is generated.
