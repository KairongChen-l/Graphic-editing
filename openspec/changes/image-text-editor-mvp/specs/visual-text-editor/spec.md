## ADDED Requirements

### Requirement: Display editable OCR overlays
The frontend SHALL display uploaded images and OCR text blocks as selectable overlays mapped to original image coordinates.

#### Scenario: Text block selection
- **WHEN** a user clicks a displayed text block
- **THEN** the UI marks the block as selected and shows its editable properties

### Requirement: Edit text block properties
The frontend SHALL allow users to edit selected text content, font size, color, bold flag, and position.

#### Scenario: Text content edit
- **WHEN** a user changes the selected block text
- **THEN** the in-memory edit state updates the block's edited text without changing the original text value

#### Scenario: Position edit
- **WHEN** a user drags a text block or changes position controls
- **THEN** the block box coordinates update in original image coordinate space

### Requirement: Provide editor workflow controls
The frontend SHALL provide controls for upload, OCR rerun, preview generation, PNG export, undo, and redo.

#### Scenario: Preview control
- **WHEN** a user requests preview generation after edits
- **THEN** the frontend sends the current blocks to the backend preview endpoint and displays the returned preview image URL

### Requirement: Compare original and realtime preview
The frontend SHALL display the editable original image and the modified realtime preview image at the same time after an image is uploaded.

#### Scenario: Editing with side-by-side preview
- **WHEN** a user edits text content or style
- **THEN** the original image pane remains editable with OCR overlays
- **AND** the realtime preview pane updates to show the rendered modified image
