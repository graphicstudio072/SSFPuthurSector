const mongoose = require('mongoose');

const eventSessionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event/Session title is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Event/Session date is required'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    category: {
      type: String,
      enum: ['General', 'Secretariat', 'Executive'],
      default: 'General',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

eventSessionSchema.index({ title: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('EventSession', eventSessionSchema);
