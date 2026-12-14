const mongoose = require('mongoose');

const figureSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, required: true },
    count: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const statusItemSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, required: true },
    status: {
      type: String,
      enum: ['Completed', 'Pending', 'In Progress'],
      default: 'Pending',
    },
  },
  { _id: false }
);

const reportTableSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    headers: { type: [String], default: [] },
    rows: { type: [[String]], default: [] },
  },
  { _id: false }
);

const secretariatDailyReportSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SecretariatMember',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Report title is required'],
      trim: true,
    },
    summary: {
      type: String,
      trim: true,
      default: '',
    },
    decisions: {
      type: String,
      trim: true,
      default: '',
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    figures: {
      type: [figureSchema],
      default: [],
    },
    statuses: {
      type: [statusItemSchema],
      default: [],
    },
    tables: {
      type: [reportTableSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SecretariatDailyReport', secretariatDailyReportSchema);
