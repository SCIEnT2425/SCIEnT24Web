const express = require('express');
const router = express.Router();
const multer = require('multer');
const reportController = require('../controllers/reportController');
const { protect, adminOnly } = require('../middleware/auth');

// PDFs are kept in memory and then uploaded to Firebase Storage.
// Cloud Run caps request bodies at 32 MB, so stay under that.
const MAX_PDF_MB = 30;
const uploadPdf = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_PDF_MB * 1024 * 1024 } }).single('file');

const handleUpload = (req, res, next) =>
  uploadPdf(req, res, (err) => {
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? `The PDF is larger than ${MAX_PDF_MB} MB. Compress it, or upload it elsewhere and paste the link.`
      : 'The upload could not be read.';
    res.status(400).json({ success: false, message });
  });

// GET /api/reports - Annual reports added from the admin portal (public)
router.get('/', reportController.listReports);

// POST /api/reports - Add or replace a year's report (Admin only)
router.post('/', protect, adminOnly, handleUpload, reportController.addReport);

// DELETE /api/reports/:id - Remove a report (Admin only)
router.delete('/:id', protect, adminOnly, reportController.deleteReport);

module.exports = router;
