## Context

The current editor uses Konva to draw the original image and then renders every OCR text block as a visible text layer. That makes OCR inaccuracies highly visible and creates duplicate text on top of the original pixels. The user expectation is closer to mature image editors: click text on the original image, edit that region, and compare the committed output in the preview pane.

## Goals / Non-Goals

**Goals:**

- Make the original pane feel like direct image editing by removing always-visible OCR text overlays.
- Preserve selectable and draggable OCR regions through transparent hit boxes.
- Provide an inline text editing surface anchored to the selected block's original-image coordinates.
- Keep realtime preview generation unchanged so exported output remains backend-rendered.
- Add regression tests that detect duplicate overlay text and verify inline editing.

**Non-Goals:**

- Perfect font identification or advanced AI inpainting.
- Replacing the backend render pipeline.
- Building a full layer system or project persistence.

## Decisions

- Use hidden/transparent Konva hit regions for all OCR blocks instead of visible text overlays. This keeps click/drag/resize behavior while avoiding duplicate text.
- Render only the selected block with a subtle selection box. This provides edit affordance without visually polluting the image.
- Add an HTML inline `textarea` positioned over the selected block in stage coordinates. HTML text editing gives better caret, IME, Chinese input, copy/paste, and multiline behavior than drawing editable text in canvas.
- Keep the right preview pane as the authoritative visual result. The left pane is for selection and inline editing; the right pane shows cleaned and redrawn pixels.
- Continue using the existing text editor panel as a secondary precise-control surface for font size, color, position, delete, and list selection.

## Risks / Trade-offs

- Inline editor can partially cover original text while editing -> Limit it to the selected block only and style it with transparent or near-transparent background.
- HTML overlay must align with Konva scaling -> Derive position from original coordinates and the same scale calculation used by the stage.
- Hidden hit regions may be hard to discover -> Show a subtle hover outline and keep the recognized-text list available.
- Very long text may overflow the OCR box -> Use textarea wrapping and keep width/height controls available.
