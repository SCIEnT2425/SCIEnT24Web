const { randomUUID } = require('crypto');
const mongoose = require('mongoose');
const AnnualReport = require('../models/AnnualReport');
const { getBucket } = require('../config/firebaseConfig');

// Accepts "2025-26", "2025–26" or "2025/26" and returns "2025–26"; null if invalid
const normalizeYear = (raw) => {
  const m = String(raw || '').trim().match(/^(\d{4})\s*[-–—/]\s*(\d{2})$/);
  if (!m) return null;
  const start = Number(m[1]);
  if ((start + 1) % 100 !== Number(m[2])) return null;
  return `${m[1]}–${m[2]}`;
};

const removeStoredFile = async (storagePath) => {
  const bucket = getBucket();
  if (!storagePath || !bucket) return;
  try {
    await bucket.file(storagePath).delete({ ignoreNotFound: true });
  } catch (err) {
    console.error('[Reports] Could not delete old PDF:', err.message);
  }
};

// GET /api/reports (public): newest year first
const listReports = async (req, res) => {
  try {
    const reports = await AnnualReport.find().sort({ year: -1 });
    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// POST /api/reports (admin): multipart form with `year` and either a `file` (PDF)
// or a `url`. Adding a report for a year that already has one replaces it.
const addReport = async (req, res) => {
  try {
    const year = normalizeYear(req.body?.year);
    if (!year) {
      return res.status(400).json({ success: false, message: 'Enter the year as e.g. 2025-26.' });
    }

    let url = String(req.body?.url || '').trim();
    let storagePath = '';

    if (req.file) {
      if (req.file.buffer.subarray(0, 5).toString() !== '%PDF-') {
        return res.status(400).json({ success: false, message: 'The file must be a PDF.' });
      }
      const bucket = getBucket();
      if (!bucket) {
        return res.status(503).json({ success: false, message: 'Firebase Storage is not configured. Check FIREBASE_* environment variables.' });
      }
      storagePath = `Annual Reports/SCIEnT_Annual_Report_${year.replace('–', '-')}_${Date.now()}.pdf`;
      const token = randomUUID();
      await bucket.file(storagePath).save(req.file.buffer, {
        contentType: 'application/pdf',
        metadata: {
          cacheControl: 'public, max-age=86400',
          metadata: { firebaseStorageDownloadTokens: token },
        },
      });
      url = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(storagePath)}?alt=media&token=${token}`;
    } else if (!/^https?:\/\/\S+$/i.test(url)) {
      return res.status(400).json({ success: false, message: 'Choose a PDF to upload or paste a link to the report.' });
    }

    const previous = await AnnualReport.findOne({ year });
    const saved = await AnnualReport.findOneAndUpdate(
      { year },
      { year, url, storagePath, createdAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (previous && previous.storagePath && previous.storagePath !== storagePath) {
      await removeStoredFile(previous.storagePath);
    }
    res.status(previous ? 200 : 201).json({ success: true, data: saved, replaced: !!previous });
  } catch (error) {
    console.error('[Reports] Add failed:', error);
    res.status(500).json({ success: false, message: 'Could not save the report.', error: error.message });
  }
};

// DELETE /api/reports/:id (admin): also removes an uploaded PDF from storage
const deleteReport = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Report not found' });
    const deleted = await AnnualReport.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Report not found' });
    await removeStoredFile(deleted.storagePath);
    res.json({ success: true, message: 'Report deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = { listReports, addReport, deleteReport };
