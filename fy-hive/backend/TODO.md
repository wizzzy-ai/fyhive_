# Bulk Subscriber Management TODO

## Backend Tasks
- [ ] Add required dependencies to package.json (csv-parser, csv-writer, xlsx, multer)
- [ ] Install new dependencies via npm install
- [ ] Add import endpoint: POST /api/newsletter/admin/subscribers/import
  - Handle file upload (CSV/Excel)
  - Parse file and extract emails
  - Add subscribers to database (skip duplicates)
  - Return success/failure counts
- [ ] Add export endpoint: GET /api/newsletter/admin/subscribers/export
  - Support CSV and Excel formats
  - Export all subscribers with fields: email, subscribedAt, unsubscribed, unsubscribedAt
  - Return file download
- [ ] Add bulk unsubscribe endpoint: POST /api/newsletter/admin/subscribers/bulk-unsubscribe
  - Accept array of emails
  - Mark as unsubscribed
  - Return updated count
- [ ] Add bulk delete endpoint: POST /api/newsletter/admin/subscribers/bulk-delete
  - Accept array of emails
  - Permanently delete subscribers
  - Return deleted count

## Testing
- [ ] Test import with sample CSV/Excel files
- [ ] Test export in both formats
- [ ] Test bulk operations with sample data
- [ ] Verify error handling for invalid files/emails

## Frontend Integration (if needed)
- [ ] Update Admin.jsx to include UI for bulk operations
- [ ] Add file upload component for import
- [ ] Add export buttons
- [ ] Add bulk action buttons
