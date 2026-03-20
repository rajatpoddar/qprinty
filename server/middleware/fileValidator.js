/**
 * File Validator Middleware
 * Validates uploaded files for type and size.
 */

const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
];

const ALLOWED_EXTENSIONS = [
  '.pdf', '.doc', '.docx',
  '.xls', '.xlsx',
  '.ppt', '.pptx',
  '.txt',
  '.png', '.jpg', '.jpeg', '.webp',
];

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

/**
 * Validate uploaded files.
 */
function validateFiles(req, res, next) {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files uploaded' });
  }

  for (const file of req.files) {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return res.status(413).json({
        error: `File "${file.originalname}" exceeds the 20MB limit`,
        maxSize: '20MB',
      });
    }

    // Check file extension
    const ext = '.' + file.originalname.split('.').pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return res.status(415).json({
        error: `File type "${ext}" is not supported`,
        allowedTypes: ALLOWED_EXTENSIONS,
      });
    }
  }

  next();
}

module.exports = { validateFiles, ALLOWED_TYPES, ALLOWED_EXTENSIONS, MAX_FILE_SIZE };
