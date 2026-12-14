const mongoose = require('mongoose');

const secretariatAttendanceRecordSchema = new mongoose.Schema(
  {
    participantType: {
      type: String,
      enum: ['secretariat_member', 'candidate'],
      default: 'secretariat_member',
    },
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SecretariatMember',
      default: null,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
      default: null,
    },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Excused'],
      required: true,
    },
  },
  { _id: false }
);

const secretariatAttendanceSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    attendanceType: {
      type: String,
      enum: ['Secretariat', 'Executive'],
      default: 'Secretariat',
    },
    records: {
      type: [secretariatAttendanceRecordSchema],
      default: [],
    },
  },
  { timestamps: true }
);

secretariatAttendanceSchema.index({ date: 1, attendanceType: 1 }, { unique: true });

module.exports = mongoose.model('SecretariatAttendance', secretariatAttendanceSchema);
