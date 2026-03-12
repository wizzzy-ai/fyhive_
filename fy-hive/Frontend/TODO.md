# TODO: Implement Unsaved Changes Detection in Settings

## Steps to Complete
- [x] Add state variables for initialSettings and hasUnsavedChanges in Settings.jsx
- [x] Set initialSettings after fetching user data
- [x] Add useEffect to compare current settings with initialSettings and update hasUnsavedChanges
- [x] Add useEffect to handle window.onbeforeunload event based on hasUnsavedChanges
- [x] Update handleSaveSettings to reset initialSettings and hasUnsavedChanges after successful save
- [ ] Test the unsaved changes prompt when navigating away without saving
