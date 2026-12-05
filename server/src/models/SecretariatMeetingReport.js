const mongoose = require('mongoose');

const secretariatMeetingReportSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventSession',
      default: null,
      index: true,
    },
    meetingTitle: {
      type: String,
      required: [true, 'Meeting title is required'],
      trim: true,
    },
    meetingDate: {
      type: Date,
      required: [true, 'Meeting date is required'],
    },
    secretariatEventsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    executiveEventsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    reportContent: {
      type: String,
      trim: true,
      default: '',
    },
    decisions: {
      type: String,
      trim: true,
      default: '',
    },
    attendanceSnapshot: {
      type: [
        {
          memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'SecretariatMember' },
          fullName: String,
          designation: String,
          secretariatPresent: { type: Number, default: 0 },
          secretariatTotal: { type: Number, default: 0 },
          executivePresent: { type: Number, default: 0 },
          executiveTotal: { type: Number, default: 0 },
        },
      ],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SecretariatMeetingReport', secretariatMeetingReportSchema);
