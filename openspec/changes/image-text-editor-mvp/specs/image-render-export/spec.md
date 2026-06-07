## ADDED Requirements

### Requirement: Generate preview images from edits
The backend SHALL generate a preview image from the original image and submitted text blocks by removing edited source text regions and drawing edited text.

#### Scenario: Preview preserves canvas dimensions
- **WHEN** preview generation succeeds for an uploaded image
- **THEN** the preview image has the same width and height as the original image

### Requirement: Export PNG from current edit state
The backend SHALL export a PNG image from the latest submitted edit state or the request payload.

#### Scenario: Export preserves dimensions and format
- **WHEN** a user exports an edited image
- **THEN** the backend returns a PNG file URL whose image dimensions match the original image

### Requirement: Preserve unedited regions
The rendering service SHALL base every preview and export on the original image instead of modifying the original file in place.

#### Scenario: Original remains unchanged
- **WHEN** preview or export generation completes
- **THEN** the original image variant remains available and unchanged
