## ADDED Requirements

### Requirement: Upload original images
The backend SHALL accept PNG and JPEG image uploads, persist the original file, and return image metadata including image ID, width, height, format, and original URL.

#### Scenario: PNG upload preserves dimensions
- **WHEN** a user uploads a PNG image
- **THEN** the backend returns the original width and height without resizing or recompressing the original image

#### Scenario: Unsupported upload is rejected
- **WHEN** a user uploads a non-image or unsupported image format
- **THEN** the backend returns a validation error and does not create an image record

### Requirement: Serve stored image variants
The backend SHALL serve original, preview, and export image variants for a known image ID.

#### Scenario: Original image retrieval
- **WHEN** a user requests `/api/image/{imageId}/original`
- **THEN** the backend returns the exact stored original image file

#### Scenario: Missing variant retrieval
- **WHEN** a user requests a variant that does not exist
- **THEN** the backend returns a not found response
