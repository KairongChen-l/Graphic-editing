## ADDED Requirements

### Requirement: Render committed workbench text from edit state
The modification workbench SHALL render changed text blocks from the current edit state even when they are not selected.

#### Scenario: Edited block is not selected
- **WHEN** a text block has edited text, changed style, changed geometry, or deleted state
- **AND** that block is not currently selected
- **THEN** the workbench renders the block according to its current edit state
- **AND** the workbench does not rely on the original image pixels for that block's visible text

### Requirement: Align workbench text style with preview style
The modification workbench SHALL use the same text style metadata that is sent to backend preview and export rendering.

#### Scenario: Text style is changed
- **WHEN** a user changes font size, color, bold state, position, or box size
- **THEN** the committed workbench rendering uses the updated style values
- **AND** the preview request includes the same updated style values

### Requirement: Render deleted blocks as removed in workbench
The modification workbench SHALL visually remove deleted OCR text blocks from the editable surface.

#### Scenario: OCR text block deleted
- **WHEN** a user deletes an OCR text block
- **THEN** the workbench hides that block's original text with a local patch representation
- **AND** the preview request marks the block as deleted
