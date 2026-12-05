const mongoose = require('mongoose');

const unitSchema = new mongoose.Schema({
  unitName: {
    type: String,
    required: [true, 'Unit name is required'],
    trim: true,
  },
  unitCode: {
    type: String,
    trim: true,
    default: '',
  },
  uniqueId: {
    type: String,
    trim: true,
    uppercase: true,
    unique: true,
    sparse: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Unit', unitSchema);
