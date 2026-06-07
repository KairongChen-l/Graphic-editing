## ADDED Requirements

### Requirement: Display original, workbench, and preview panes
The editor SHALL display an immutable original reference pane, an editable modification workbench pane, and a final preview pane after an image is uploaded.

#### Scenario: Uploaded image workspace
- **WHEN** a user uploads and OCRs an image
- **THEN** the UI displays panes labeled original, modification, and preview
- **AND** the original pane remains visually unchanged by edits
- **AND** the modification pane is the primary interactive editing surface
- **AND** the preview pane displays the backend rendered output when available

### Requirement: Keep edits visible in the modification pane
The modification pane SHALL keep edited text blocks visually represented after the user selects a different block.

#### Scenario: Moving from one edited block to another
- **WHEN** a user edits text block A in the modification pane
- **AND** the user selects text block B
- **THEN** text block A remains visible in the modification pane with its edited text
- **AND** text block A does not visually revert to its original source text

### Requirement: Preserve final preview comparison
The preview pane SHALL remain visible while users edit in the modification pane.

#### Scenario: Workbench edit updates final preview
- **WHEN** a user changes text content or style in the modification pane
- **THEN** the preview endpoint receives the changed block state
- **AND** the preview pane updates to the latest backend-rendered image
