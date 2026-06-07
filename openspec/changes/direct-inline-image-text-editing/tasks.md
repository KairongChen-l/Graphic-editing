## 1. Test Coverage

- [x] 1.1 Add EditorCanvas unit coverage for transparent OCR hit regions and selected-only inline editor rendering
- [x] 1.2 Add EditorPage unit coverage proving inline edits update block state and realtime preview
- [x] 1.3 Update Playwright coverage to detect clean original-pane editing and preview output

## 2. Direct Inline Editing

- [x] 2.1 Refactor EditorCanvas to hide full OCR text overlays while preserving selection, drag, and resize hit regions
- [x] 2.2 Add a stage-aligned inline text editor for the selected block
- [x] 2.3 Add subtle hover and selected affordance styling without duplicating image text
- [x] 2.4 Keep right-side panel controls synchronized with inline editor changes

## 3. Verification And Review

- [x] 3.1 Run frontend unit tests and production build
- [x] 3.2 Run Playwright browser E2E verification
- [x] 3.3 Validate OpenSpec change and review for regressions
- [x] 3.4 Restart local services for user inspection
