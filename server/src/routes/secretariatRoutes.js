const express = require('express');
const SecretariatMember = require('../models/SecretariatMember');
const SecretariatAttendance = require('../models/SecretariatAttendance');
const { verifyToken, isSecretariatMember } = require('../middleware/auth');
const { formatDateYMD } = require('../utils/dateUtils');

const router = express.Router();

router.use(verifyToken, isSecretariatMember);

// GET /api/secretariat/dashboard - Personal Secretariat Member dashboard & attendance history
router.get('/dashboard', async (req, res, next) => {
  try {
    const member = await SecretariatMember.findOne({ userId: req.user._id }).lean();
    if (!member) {
      return res.status(404).json({ message: 'Secretariat Member profile not found.' });
    }

    const sheets = await SecretariatAttendance.find({
      'records.memberId': member._id,
    })
      .sort({ date: -1 })
      .lean();

    let presentCount = 0;
    let absentCount = 0;
    let excusedCount = 0;

    const history = sheets.map((sheet) => {
      const rec = sheet.records.find((r) => String(r.memberId) === String(member._id));
      const status = rec ? rec.status : 'Absent';
      if (status === 'Present') presentCount += 1;
      else if (status === 'Excused') excusedCount += 1;
      else absentCount += 1;

      return {
        _id: sheet._id,
        date: formatDateYMD(sheet.date),
        attendanceType: sheet.attendanceType || 'Secretariat',
        status,
        markedAt: sheet.updatedAt || sheet.createdAt,
      };
    });

    const totalMarked = history.length;
    const attendancePercentage = totalMarked > 0 ? Math.round((presentCount / totalMarked) * 100) : 0;

    return res.json({
      member: {
        _id: member._id,
        fullName: member.fullName,
        designation: member.designation,
        phone: member.phone,
        username: req.user.username,
        createdAt: member.createdAt,
      },
      summary: {
        totalMarked,
        presentCount,
        absentCount,
        excusedCount,
        attendancePercentage,
        latestStatus: history.length > 0 ? history[0].status : null,
        latestDate: history.length > 0 ? history[0].date : null,
      },
      history,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
