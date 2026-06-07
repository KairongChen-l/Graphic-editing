## 1. Planning And Git

- [x] 1.1 Commit the current working baseline before three-pane changes
- [x] 1.2 Create OpenSpec proposal, design, specs, and tasks for the three-pane workbench

## 2. Test Coverage

- [x] 2.1 Add EditorCanvas tests for committed edited text remaining visible after selection changes
- [x] 2.2 Add EditorPage tests for original/workbench/preview panes and no reversion behavior
- [x] 2.3 Update Playwright E2E to edit one block, select another, and verify the first edit remains visible

## 3. Implementation

- [x] 3.1 Add/read-only image pane component for original and preview panes
- [x] 3.2 Refactor editor layout to three-pane workspace plus property panel
- [x] 3.3 Extend EditorCanvas workbench rendering with committed overlays for changed blocks
- [x] 3.4 Keep inline editor, right-side panel controls, and preview requests synchronized
- [x] 3.5 Improve workbench text style alignment for font family, size, color, bold, line height, and rotation

## 4. Verification And Review

- [x] 4.1 Run frontend unit tests and production build
- [x] 4.2 Run Playwright browser E2E verification
- [x] 4.3 Run backend tests, npm audit, and OpenSpec validation
- [x] 4.4 Review changed code for state consistency, rendering regressions, and stale preview risks
- [x] 4.5 Commit the three-pane workbench implementation
- [x] 4.6 Restart local services for user inspection
