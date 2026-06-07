## Why

The current original editing pane renders OCR text overlays on top of the source image, which creates duplicated text, visual noise, and the feeling that users are editing a separate layer rather than the image itself. The product needs a direct inline editing experience where users click text on the original image, edit in place, and compare against a clean realtime preview.

## What Changes

- Replace always-visible OCR text overlays in the original pane with transparent hit regions and subtle selection affordances.
- Add inline text editing on the selected original-image region so users can modify text where it appears in the image.
- Keep the original pane visually clean by showing text only for the selected editable region, while the realtime preview pane remains the source of final rendered output.
- Add test coverage for the no-duplicate-text editing experience, inline editing behavior, and browser-visible preview quality.

## Capabilities

### New Capabilities

- `direct-inline-editing`: Covers the original-pane interaction model for direct image text editing without full OCR text overlay duplication.

### Modified Capabilities

None.

## Impact

- Frontend canvas interaction and rendering behavior in `frontend/src/components/EditorCanvas.tsx`.
- Editor page state flow in `frontend/src/pages/EditorPage.tsx`.
- Frontend styling for selected regions and inline editor affordances.
- Unit and Playwright E2E tests covering browser-visible behavior.
