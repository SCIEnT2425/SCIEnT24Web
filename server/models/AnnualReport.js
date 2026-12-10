const mongoose = require("mongoose");

// An annual report PDF added from the admin portal; listed on the public /reports page
const annualReportSchema = new mongoose.Schema({
  // Academic year as shown on the site, e.g. "2025–26" (en dash)
  year: { type: String, required: true, unique: true, trim: true },
  url: { type: String, required: true, trim: true },
  // Firebase Storage path when the PDF was uploaded here (empty for pasted links)
  storagePath: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("AnnualReport", annualReportSchema);
