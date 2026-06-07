## Why

The editor still treats the left canvas as a temporary input surface over the original image. After editing one text block and selecting another, the previous block can appear to revert to the original pixels in the editing pane, which breaks user trust. The product needs a professional three-pane workflow: immutable original reference, persistent workbench editing, and final rendered preview.

## What Changes

- Replace the two-pane original/preview workspace with three panes: original reference, modification workbench, and final preview.
- Introduce a persistent workbench display model where edited blocks remain visible after selection changes.
- Keep inline editing in the workbench while using local text rendering for committed edits and backend preview rendering for final output.
- Improve style consistency by aligning frontend workbench rendering with backend font fallback, size, color, weight, and line-height data.
- Add tests that prevent edited text from reverting visually when users move to the next block.

## Capabilities

### New Capabilities

- `three-pane-workbench`: Covers the original/reference, modification/workbench, and preview/final workspace behavior.
- `workbench-text-rendering`: Covers persistent edited text rendering in the modification pane and style alignment with block metadata.

### Modified Capabilities

None.

## Impact

- Frontend editor state and layout in `frontend/src/pages/EditorPage.tsx`.
- Canvas rendering behavior in `frontend/src/components/EditorCanvas.tsx`.
- New or refactored image view component for read-only original and preview panes.
- Styling in `frontend/src/styles.css`.
- Unit and Playwright E2E coverage for three-pane behavior and no visual reversion.
