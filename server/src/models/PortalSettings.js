const mongoose = require('mongoose');

const posterSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: '',
    },
    imageUrl: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const portalSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    posters: {
      type: [posterSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PortalSettings', portalSettingsSchema);
