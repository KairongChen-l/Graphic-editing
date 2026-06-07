## 1. OpenSpec And Project Setup

- [x] 1.1 Initialize OpenSpec change artifacts for proposal, specs, design, and tasks
- [x] 1.2 Add root documentation and ignore rules for generated artifacts
- [x] 1.3 Add backend and frontend project scaffolds with test commands

## 2. Backend TDD Implementation

- [x] 2.1 Add backend tests for upload, OCR fallback, image serving, preview, and export
- [x] 2.2 Implement FastAPI app, routers, and Pydantic models
- [x] 2.3 Implement local storage service and metadata persistence
- [x] 2.4 Implement OCR service with optional PaddleOCR and deterministic fallback
- [x] 2.5 Implement render service preserving original image dimensions

## 3. Frontend TDD Implementation

- [x] 3.1 Add frontend tests for API client, editor panel, toolbar, and page workflow
- [x] 3.2 Implement TypeScript image/text types and API client
- [x] 3.3 Implement toolbar, canvas, text editor panel, and editor page
- [x] 3.4 Add responsive editor styling without a marketing landing page

## 4. Integration And Verification

- [x] 4.1 Run backend tests
- [x] 4.2 Run frontend tests
- [x] 4.3 Run frontend build and backend import smoke checks
- [x] 4.4 Validate OpenSpec change

## 5. Review

- [x] 5.1 Review backend code for correctness, error handling, and image integrity risks
- [x] 5.2 Review frontend code for state consistency, coordinate mapping, and UX regressions
- [x] 5.3 Fix review findings and rerun affected tests

## 6. Acceptance Fixes

- [x] 6.1 Replace single-canvas preview toggle with side-by-side original editing and realtime preview panes
- [x] 6.2 Use a Chinese-safe canvas font fallback for editable overlays to avoid square glyph rendering
- [x] 6.3 Add unit and browser E2E coverage for side-by-side realtime preview behavior
