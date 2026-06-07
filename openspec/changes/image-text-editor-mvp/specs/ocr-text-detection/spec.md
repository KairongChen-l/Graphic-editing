## ADDED Requirements

### Requirement: Run OCR for an uploaded image
The backend SHALL expose an OCR endpoint that returns recognized text blocks for an uploaded image.

#### Scenario: OCR response shape
- **WHEN** OCR is requested for a known image ID
- **THEN** the response contains the image ID and a list of text blocks with ID, original text, edited text, polygon box, confidence, and style

#### Scenario: OCR for unknown image
- **WHEN** OCR is requested for an unknown image ID
- **THEN** the backend returns a not found response

### Requirement: Provide deterministic OCR fallback
The backend SHALL provide a deterministic fallback OCR result when PaddleOCR is unavailable so local development and tests remain runnable.

#### Scenario: PaddleOCR unavailable
- **WHEN** PaddleOCR cannot be imported or initialized
- **THEN** the OCR endpoint returns a valid empty or fallback text block list instead of crashing the server
