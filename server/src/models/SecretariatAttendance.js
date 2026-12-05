const mongoose = require('mongoose');

const secretariatAttendanceRecordSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SecretariatMember',
      required: true,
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
