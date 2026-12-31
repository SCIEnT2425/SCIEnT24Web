const express = require('express');
const router = express.Router();
const multer = require('multer');
const homePhotos = require('../controllers/homePhotoController');
const { protect, adminOnly } = require('../middleware/auth');

// nginx caps request bodies at 10 MB, so stay under that
const MAX_IMAGE_MB = 8;
const uploadImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024 } }).single('image');

const handleUpload = (req, res, next) =>
  uploadImage(req, res, (err) => {
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? `The photo is larger than ${MAX_IMAGE_MB} MB. Choose a smaller one.`
      : 'The upload could not be read.';
    res.status(400).json({ success: false, message });
  });

const admin = [protect, adminOnly];

// Public: photos for the home page carousel
router.get('/', homePhotos.listPhotos);
router.get('/:id/image', homePhotos.showImage);

// Admin portal
router.get('/all', admin, homePhotos.listAllPhotos);
router.post('/', admin, handleUpload, homePhotos.addPhoto);
router.put('/order', admin, homePhotos.reorderPhotos); // before /:id, which would match it
router.put('/:id', admin, handleUpload, homePhotos.updatePhoto);
router.post('/:id/remove', admin, homePhotos.removePhoto);
router.post('/:id/restore', admin, homePhotos.restorePhoto);
router.delete('/:id', admin, homePhotos.deletePhoto);

module.exports = router;
