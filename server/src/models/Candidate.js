const mongoose = require('mongoose');

const DESIGNATIONS = [
  'President',
  'General Secretary',
  'Executive Secretary',
  'GD Secretary',
  'QD Secretary',
  'Wefri Secretary',
  "Let's Smile Secretary",
  'Public Relations Secretary',
  'Smart Core Secretary',
  'Secretariat Member',
];

const candidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Candidate name is required'],
    trim: true,
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  designation: {
    type: String,
    required: [true, 'Designation is required'],
    enum: {
      values: DESIGNATIONS,
      message: 'Please select a valid designation',
    },
    trim: true,
  },
  unitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Unit',
    required: [true, 'Unit reference is required'],
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Candidate', candidateSchema);
module.exports.DESIGNATIONS = DESIGNATIONS;
