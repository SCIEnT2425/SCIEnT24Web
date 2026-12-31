const mongoose = require('mongoose');
const sharp = require('sharp');
const HomePhoto = require('../models/HomePhoto');
const { getBucket } = require('../config/firebaseConfig');
const { uploadTeamPhoto } = require('../utils/teamPhotos');

// Fewer than 3 leaves gaps in the carousel; more than 12 makes the home page slow
const MIN_PHOTOS = 3;
const MAX_PHOTOS = 12;
const MAX_SIDE = 1600;

const active = { removedAt: null };
const byOrder = { order: 1, createdAt: 1 };

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps a handler so every failure is answered in the same { success, message } shape
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors).map((e) => e.message).join('; ');
      return res.status(400).json({ success: false, message });
    }
    console.error('[Home photos]', error);
    res.status(500).json({ success: false, message: 'Something went wrong on the server. Please try again.' });
  }
};

const findPhoto = async (id) => {
  const photo = mongoose.isValidObjectId(id) ? await HomePhoto.findById(id) : null;
  if (!photo) throw new HttpError(404, 'Photo not found. Refresh the page and try again.');
  return photo;
};

const readText = (body, fallback = {}) => {
  const title = String(body?.title ?? fallback.title ?? '').trim();
  if (!title) throw new HttpError(400, 'Enter a caption for the photo.');
  return { title, alt: String(body?.alt ?? fallback.alt ?? '').trim() || title };
};

const nextOrder = async () => {
  const last = await HomePhoto.findOne(active).sort({ order: -1 });
  return last ? last.order + 1 : 0;
};

const checkRoom = async () => {
  if ((await HomePhoto.countDocuments(active)) >= MAX_PHOTOS) {
    throw new HttpError(409, `The home page can show up to ${MAX_PHOTOS} photos. Remove one first.`);
  }
};

// Shrinks the photo and stores it in Firebase, the same way as team member photos
const storeImage = async (file) => {
  const bucket = getBucket();
  if (!bucket) throw new HttpError(503, 'Firebase Storage is not configured. Check FIREBASE_* environment variables.');

  let jpeg;
  try {
    const image = sharp(file.buffer);
    const { format } = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error(`unsupported format ${format}`);
    jpeg = await image
      .rotate() // honour the camera's rotation
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#000' })
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toBuffer();
  } catch (err) {
    throw new HttpError(400, 'That file could not be read. Use a JPG, PNG or WebP photo.');
  }

  const name = file.originalname.replace(/\.[^.]*$/, '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storagePath = `Home/carousel/${Date.now()}_${name}.jpg`;
  return { storagePath, url: await uploadTeamPhoto(bucket, storagePath, jpeg) };
};

const discardFile = (storagePath) =>
  getBucket().file(storagePath).delete({ ignoreNotFound: true });

// GET /api/home-photos (public): photos in display order. Empty when there are too
// few to fill the carousel; the page then shows its backup photos.
const listPhotos = handle(async (req, res) => {
  const photos = await HomePhoto.find(active, 'storagePath title alt').sort(byOrder).lean();
  const data = photos.map(({ _id, storagePath, title, alt }) => ({
    _id,
    title,
    alt,
    // `v` changes when the photo is replaced, so browsers never show the old one
    url: `/api/home-photos/${_id}/image?v=${storagePath.match(/\d+/)?.[0] || 0}`,
  }));
  res.set('Cache-Control', 'no-cache');
  res.json({ success: true, data: data.length >= MIN_PHOTOS ? data : [] });
});

// GET /api/home-photos/:id/image (public): the photo itself, read from Firebase.
// The 3D carousel may not draw images straight from Firebase links, because the
// bucket sends no CORS header, so they come through this server instead.
const showImage = handle(async (req, res) => {
  const photo = await findPhoto(req.params.id);
  if (photo.removedAt) throw new HttpError(404, 'This photo is no longer on the home page.');
  const bucket = getBucket();
  if (!bucket) throw new HttpError(503, 'Firebase Storage is not configured.');
  const [jpeg] = await bucket.file(photo.storagePath).download();
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type('jpeg').send(jpeg);
});

// GET /api/home-photos/all (admin): also the photos taken off the page
const listAllPhotos = handle(async (req, res) => {
  const [shown, removed] = await Promise.all([
    HomePhoto.find(active).sort(byOrder).lean(),
    HomePhoto.find({ removedAt: { $ne: null } }).sort({ removedAt: -1 }).lean(),
  ]);
  res.json({ success: true, data: { shown, removed, min: MIN_PHOTOS, max: MAX_PHOTOS } });
});

// POST /api/home-photos (admin): multipart form with `image`, `title` and `alt`
const addPhoto = handle(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a photo to upload.');
  const text = readText(req.body);
  await new HomePhoto({ ...text, url: 'pending', storagePath: 'pending' }).validate();
  await checkRoom();
  const stored = await storeImage(req.file);
  try {
    const photo = await HomePhoto.create({ ...text, ...stored, order: await nextOrder() });
    res.status(201).json({ success: true, data: photo });
  } catch (error) {
    await discardFile(stored.storagePath).catch(() => {}); // no record, so nothing would ever clean it up
    throw error;
  }
});

// PUT /api/home-photos/:id (admin): change the text and, with an `image`, the photo.
// The photo it replaces moves to the removed list.
const updatePhoto = handle(async (req, res) => {
  const photo = await findPhoto(req.params.id);
  if (photo.removedAt) throw new HttpError(409, 'Put this photo back on the home page before editing it.');
  const previous = { url: photo.url, storagePath: photo.storagePath, title: photo.title, alt: photo.alt };
  photo.set(readText(req.body, photo));
  await photo.validate();

  if (!req.file) {
    await photo.save();
    return res.json({ success: true, data: photo });
  }
  const stored = await storeImage(req.file);
  try {
    photo.set(stored);
    await photo.save();
  } catch (error) {
    await discardFile(stored.storagePath).catch(() => {});
    throw error;
  }
  await HomePhoto.create({ ...previous, removedAt: new Date() });
  res.json({ success: true, data: photo });
});

// PUT /api/home-photos/order (admin): { ids } lists every shown photo in its new order
const reorderPhotos = handle(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  const current = (await HomePhoto.find(active, '_id').lean()).map((p) => String(p._id));
  const sameSet = ids.length === current.length && new Set(ids).size === ids.length && ids.every((id) => current.includes(id));
  if (!sameSet) throw new HttpError(409, 'The photos have changed since you opened this page. Refresh and try again.');
  await HomePhoto.bulkWrite(ids.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { order } } })));
  res.json({ success: true });
});

// POST /api/home-photos/:id/remove (admin): off the page, file kept
const removePhoto = handle(async (req, res) => {
  const photo = await findPhoto(req.params.id);
  if (!photo.removedAt) {
    if ((await HomePhoto.countDocuments(active)) <= MIN_PHOTOS) {
      throw new HttpError(409, `The home page needs at least ${MIN_PHOTOS} photos. Add or replace one instead.`);
    }
    photo.removedAt = new Date();
    await photo.save();
  }
  res.json({ success: true });
});

// POST /api/home-photos/:id/restore (admin): back on the page, at the end
const restorePhoto = handle(async (req, res) => {
  const photo = await findPhoto(req.params.id);
  if (photo.removedAt) {
    await checkRoom();
    photo.set({ removedAt: null, order: await nextOrder() });
    await photo.save();
  }
  res.json({ success: true });
});

// DELETE /api/home-photos/:id (admin): deletes the file from Firebase for good
const deletePhoto = handle(async (req, res) => {
  const photo = await findPhoto(req.params.id);
  if (!photo.removedAt) throw new HttpError(409, 'Remove the photo from the home page before deleting it.');
  if (!getBucket()) throw new HttpError(503, 'Firebase Storage is not configured. Check FIREBASE_* environment variables.');
  await discardFile(photo.storagePath); // first, so a failure leaves the photo listed for another try
  await photo.deleteOne();
  res.json({ success: true });
});

module.exports = {
  listPhotos,
  showImage,
  listAllPhotos,
  addPhoto,
  updatePhoto,
  reorderPhotos,
  removePhoto,
  restorePhoto,
  deletePhoto,
};
