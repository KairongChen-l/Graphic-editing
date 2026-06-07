## ADDED Requirements

### Requirement: Keep original pane free of duplicate OCR text
The editor SHALL NOT render every recognized OCR text value as a visible text overlay on top of the original image.

#### Scenario: Uploaded image with OCR blocks
- **WHEN** an uploaded image has recognized text blocks
- **THEN** the original editing pane displays the source image without drawing duplicate OCR text for every block
- **AND** the blocks remain selectable through transparent or subtle hit regions

### Requirement: Inline edit the selected image text region
The editor SHALL provide an inline text editing surface anchored to the selected OCR block's image coordinates.

#### Scenario: Editing selected text in place
- **WHEN** a user selects a text block in the original editing pane
- **THEN** the selected block shows a clear but minimal edit affordance at the original text location
- **AND** changing the inline text updates the selected block's edited text

### Requirement: Preserve realtime preview comparison
The editor SHALL keep the modified preview pane visible while inline editing in the original pane.

#### Scenario: Inline edit updates preview
- **WHEN** a user changes selected text through the inline editor
- **THEN** the preview endpoint receives the current changed block state
- **AND** the realtime preview pane updates to the rendered modified image
