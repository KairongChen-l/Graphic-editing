## Context

The current app has an original editing pane and a realtime preview pane. The original pane is still based on the original image and only overlays the selected block's inline editor. This makes previously edited blocks disappear from the editing surface when another block is selected. Mature image editors avoid this by separating the immutable source reference from the working document and final preview/export result.

## Goals / Non-Goals

**Goals:**

- Display three simultaneous panes: original reference, modification workbench, and final preview.
- Make the modification workbench persistent: every edited, added, or deleted block remains visually represented after selection changes.
- Keep inline editing in the workbench and preserve right-side precise property controls.
- Render committed workbench text locally with the same style metadata sent to backend preview/export.
- Keep backend preview/export as the source of final rendered pixels.
- Add unit and E2E coverage for no visual reversion when moving between edited blocks.

**Non-Goals:**

- Full PSD-style layer persistence.
- Perfect proprietary font identification.
- AI background inpainting upgrades beyond the current backend render service.

## Decisions

- Add a read-only image pane component for original and preview. This keeps the workbench canvas focused on editing behavior.
- Extend `EditorCanvas` with a `mode` prop:
  - `workbench`: displays transparent hit regions, inline editor for the selected block, and committed local text overlays for changed blocks.
  - `reference`: not used initially because read-only panes are simpler as images.
- Use local committed overlays in the workbench rather than switching the workbench base image to `previewUrl`. This avoids stale backend requests and makes edits visible immediately.
- Keep changed-block detection centralized in `EditorPage` so the workbench can know which blocks are changed compared with OCR originals.
- Add a workbench overlay style that fills the selected block with a sampled-light background and renders edited text with the block's color, font size, bold flag, font family fallback, line height, and rotation.

## Risks / Trade-offs

- Local workbench overlays are an approximation of backend final pixels -> Use the preview pane as the authoritative final render and keep local styles aligned with backend metadata.
- Rendering committed overlays without true background inpainting can show slight patch differences -> Use a clean selected/committed patch fill and prioritize immediate user trust over perfect local pixel output.
- Three panes can become cramped on smaller screens -> Use a responsive grid that stacks panes while preserving labels and panel access.
- OCR over-segmentation still affects edit objects -> Keep right-side list selection and plan OCR merge/split as a later capability.
