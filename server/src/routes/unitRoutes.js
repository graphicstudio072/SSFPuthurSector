const express = require('express');
const mongoose = require('mongoose');
const Unit = require('../models/Unit');
const Candidate = require('../models/Candidate');
const Attendance = require('../models/Attendance');
const { verifyToken, blockUnitAdminMutations, isUnitAdmin } = require('../middleware/auth');
const { normalizeUtcDate, formatDateYMD } = require('../utils/dateUtils');

const router = express.Router();

// Strictly read-only GET endpoints for Unit Admin
router.use(verifyToken, blockUnitAdminMutations, isUnitAdmin);

// GET /api/unit/dashboard - Read-only dashboard, summary counts, and participant status list
router.get('/dashboard', async (req, res, next) => {
  try {
    const unitObjectId = req.user.unitId._id || req.user.unitId;
    const { attendanceId, eventName, date, search, status } = req.query;

    const [unit, candidates, allUnitAttendances] = await Promise.all([
      Unit.findById(unitObjectId).lean(),
      Candidate.find({ unitId: unitObjectId }).sort({ name: 1 }).lean(),
      Attendance.find({ unitId: unitObjectId }).sort({ date: -1, createdAt: -1 }).lean(),
    ]);

    if (!unit) {
      return res.status(404).json({ message: 'Assigned unit not found.' });
    }

    // Build list of available events/dates for the filter dropdown
    const events = allUnitAttendances.map((sheet) => {
      const present = sheet.records.filter((r) => r.status === 'Present').length;
      const absent = sheet.records.filter((r) => r.status === 'Absent').length;
      return {
        _id: sheet._id,
        eventName: sheet.eventName,
        date: formatDateYMD(sheet.date),
        presentCount: present,
        absentCount: absent,
        totalRecorded: present + absent,
      };
    });

    // Determine which attendance sheet is selected (default: latest session)
    let selectedSheet = null;
    if (attendanceId && mongoose.Types.ObjectId.isValid(attendanceId)) {
      selectedSheet = allUnitAttendances.find((a) => String(a._id) === String(attendanceId)) || null;
    } else if (eventName || date) {
      const targetDate = date ? formatDateYMD(normalizeUtcDate(date)) : null;
      selectedSheet =
        allUnitAttendances.find((a) => {
          const matchEvent = eventName
            ? a.eventName.toLowerCase() === String(eventName).trim().toLowerCase()
            : true;
          const matchDate = targetDate ? formatDateYMD(a.date) === targetDate : true;
          return matchEvent && matchDate;
        }) || null;
    } else if (allUnitAttendances.length > 0) {
      selectedSheet = allUnitAttendances[0];
    }

    const recordMap = new Map();
    if (selectedSheet) {
      for (const rec of selectedSheet.records) {
        recordMap.set(String(rec.candidateId), rec.status);
      }
    }

    const allParticipants = candidates.map((c) => ({
      _id: c._id,
      name: c.name,
      phone: c.phone,
      designation: c.designation || '',
      status: selectedSheet ? recordMap.get(String(c._id)) || 'Not Marked' : 'Not Marked',
    }));

    const presentCount = allParticipants.filter((p) => p.status === 'Present').length;
    const absentCount = allParticipants.filter((p) => p.status === 'Absent').length;
    const totalMembers = candidates.length;

    let filteredParticipants = allParticipants;
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      filteredParticipants = filteredParticipants.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q) ||
          p.designation.toLowerCase().includes(q)
      );
    }

    if (status && status !== 'all') {
      filteredParticipants = filteredParticipants.filter((p) => p.status === status);
    }

    return res.json({
      unit,
      summary: {
        totalMembers,
        presentCount,
        absentCount,
        notMarkedCount: totalMembers - presentCount - absentCount,
        attendancePercentage:
          presentCount + absentCount > 0
            ? Math.round((presentCount / (presentCount + absentCount)) * 100)
            : 0,
        selectedAttendanceId: selectedSheet ? selectedSheet._id : null,
        selectedEventName: selectedSheet ? selectedSheet.eventName : null,
        selectedDate: selectedSheet ? formatDateYMD(selectedSheet.date) : null,
      },
      events,
      participants: filteredParticipants,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
