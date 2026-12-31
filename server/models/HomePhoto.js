const mongoose = require("mongoose");

// A photo in the home page carousel, managed from the admin portal's Home Page tab
const homePhotoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    // Where the file is in Firebase Storage, so it can be deleted later
    storagePath: { type: String, required: true },
    // Caption under the photo
    title: { type: String, required: true, trim: true, maxlength: 60 },
    // What the photo shows, for screen readers
    alt: { type: String, required: true, trim: true, maxlength: 200 },
    order: { type: Number, default: 0 },
    // Set when an admin takes the photo off the page; the file is kept until deleted
    removedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HomePhoto", homePhotoSchema);
