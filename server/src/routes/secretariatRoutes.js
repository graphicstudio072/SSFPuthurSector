const express = require('express');
const mongoose = require('mongoose');
const SecretariatMember = require('../models/SecretariatMember');
const SecretariatAttendance = require('../models/SecretariatAttendance');
const SecretariatDailyReport = require('../models/SecretariatDailyReport');
const EventSession = require('../models/EventSession');
const EventFinance = require('../models/EventFinance');
const FinanceEntry = require('../models/FinanceEntry');
const SecretariatMeetingReport = require('../models/SecretariatMeetingReport');
const {
  verifyToken,
  isSecretariatMember,
  isGeneralSecretary,
  isFinanceSecretary,
} = require('../middleware/auth');
const { formatDateYMD, normalizeUtcDate } = require('../utils/dateUtils');
const { buildDeterministicAIReport } = require('../services/aiReportFormatter');

const router = express.Router();

router.use(verifyToken, isSecretariatMember);

async function getCurrentMember(req) {
  return SecretariatMember.findOne({ userId: req.user._id }).lean();
}

async function computeFinanceRange(startDate, endDate) {
  const [priorEntries, rangeEntries] = await Promise.all([
    FinanceEntry.find({ date: { $lt: startDate } }).lean(),
    FinanceEntry.find({ date: { $gte: startDate, $lte: endDate } })
      .populate('eventId', 'title')
      .sort({ date: -1, createdAt: -1 })
      .lean(),
  ]);

  let openingBalance = 0;
  for (const e of priorEntries) {
    openingBalance += e.type === 'Income' ? Number(e.amount) || 0 : -(Number(e.amount) || 0);
  }

  let totalIncome = 0;
  let totalExpense = 0;
  const transactions = rangeEntries.map((e) => {
    const amt = Number(e.amount) || 0;
    if (e.type === 'Income') totalIncome += amt;
    else totalExpense += amt;
    return {
      _id: e._id,
      type: e.type,
      category: e.category,
      description: e.description,
      amount: amt,
      date: formatDateYMD(e.date),
      eventName: e.eventId?.title || null,
    };
  });

  const closingBalance = openingBalance + totalIncome - totalExpense;
  return {
    openingBalance,
    totalIncome,
    totalExpense,
    closingBalance,
    transactions,
  };
}

function summarizeAttendanceSheets(sheets, membersMap, isSingleDay = false) {
  let presentCount = 0;
  let absentCount = 0;
  let excusedCount = 0;
  const memberRows = [];

  if (isSingleDay && sheets.length > 0) {
    const sheet = sheets[0];
    for (const rec of sheet.records || []) {
      const m = membersMap.get(String(rec.memberId));
      if (rec.status === 'Present') presentCount += 1;
      else if (rec.status === 'Excused') excusedCount += 1;
      else absentCount += 1;

      memberRows.push({
        memberId: rec.memberId,
        fullName: m?.fullName || 'Member',
        designation: m?.designation || '',
        status: rec.status,
      });
    }
    const totalMembers = memberRows.length;
    const attendancePercentage =
      totalMembers > 0 ? Math.round((presentCount / totalMembers) * 100) : 0;
    return {
      totalMembers,
      presentCount,
      absentCount,
      excusedCount,
      attendancePercentage,
      sessionsCount: 1,
      memberRows,
    };
  }

  let totalMarks = 0;
  for (const sheet of sheets) {
    for (const rec of sheet.records || []) {
      totalMarks += 1;
      if (rec.status === 'Present') presentCount += 1;
      else if (rec.status === 'Excused') excusedCount += 1;
      else absentCount += 1;
    }
  }
  const attendancePercentage = totalMarks > 0 ? Math.round((presentCount / totalMarks) * 100) : 0;
  return {
    totalMembers: membersMap.size,
    totalMarks,
    presentCount,
    absentCount,
    excusedCount,
    attendancePercentage,
    sessionsCount: sheets.length,
    memberRows: [],
  };
}

// GET /api/secretariat/dashboard - Personal Secretariat Member dashboard & attendance history
router.get('/dashboard', async (req, res, next) => {
  try {
    const member = await getCurrentMember(req);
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

// ==================== DAILY REPORTS (RBAC: GENERAL SECRETARY ONLY FOR CREATE/EDIT/DELETE) ====================

// GET /api/secretariat/daily-reports - View daily reports (General Secretary sees all; others read-only)
router.get('/daily-reports', async (req, res, next) => {
  try {
    const { date, startDate, endDate } = req.query;
    const filter = {};

    if (date) {
      const exact = normalizeUtcDate(date);
      if (exact) filter.date = exact;
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        const s = normalizeUtcDate(startDate);
        if (s) filter.date.$gte = s;
      }
      if (endDate) {
        const e = normalizeUtcDate(endDate);
        if (e) filter.date.$lte = e;
      }
      if (Object.keys(filter.date).length === 0) delete filter.date;
    }

    const reports = await SecretariatDailyReport.find(filter)
      .populate('memberId', 'fullName designation')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return res.json({
      reports: reports.map((r) => ({
        ...r,
        date: formatDateYMD(r.date),
        authorName: r.memberId?.fullName || 'General Secretary',
        authorDesignation: r.memberId?.designation || 'General Secretary',
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/secretariat/daily-reports - Create Daily Report (General Secretary Only)
router.post('/daily-reports', isGeneralSecretary, async (req, res, next) => {
  try {
    const member = await getCurrentMember(req);
    if (!member) {
      return res.status(404).json({ message: 'Secretariat Member profile not found.' });
    }

    const { date, title, summary, decisions, remarks, figures, statuses, tables } = req.body || {};
    if (!date || !title || !String(title).trim()) {
      return res.status(400).json({ message: 'Report date and activity/event title are required.' });
    }

    const normalizedDate = normalizeUtcDate(date);
    if (!normalizedDate) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const created = await SecretariatDailyReport.create({
      memberId: member._id,
      date: normalizedDate,
      title: String(title).trim(),
      summary: summary ? String(summary).trim() : '',
      decisions: decisions ? String(decisions).trim() : '',
      remarks: remarks ? String(remarks).trim() : '',
      figures: Array.isArray(figures) ? figures : [],
      statuses: Array.isArray(statuses) ? statuses : [],
      tables: Array.isArray(tables) ? tables : [],
    });

    return res.status(201).json({
      message: 'Daily report saved successfully.',
      report: {
        ...created.toObject(),
        date: formatDateYMD(created.date),
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/secretariat/daily-reports/:id - Edit Daily Report (General Secretary Only)
router.put('/daily-reports/:id', isGeneralSecretary, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await SecretariatDailyReport.findById(id);
    if (!report) {
      return res.status(404).json({ message: 'Daily report not found.' });
    }

    const { date, title, summary, decisions, remarks, figures, statuses, tables } = req.body || {};
    if (date) {
      const d = normalizeUtcDate(date);
      if (d) report.date = d;
    }
    if (title !== undefined) report.title = String(title).trim();
    if (summary !== undefined) report.summary = String(summary).trim();
    if (decisions !== undefined) report.decisions = String(decisions).trim();
    if (remarks !== undefined) report.remarks = String(remarks).trim();
    if (Array.isArray(figures)) report.figures = figures;
    if (Array.isArray(statuses)) report.statuses = statuses;
    if (Array.isArray(tables)) report.tables = tables;

    await report.save();
    return res.json({
      message: 'Daily report updated successfully.',
      report: {
        ...report.toObject(),
        date: formatDateYMD(report.date),
      },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/secretariat/daily-reports/:id - Delete Daily Report (General Secretary Only)
router.delete('/daily-reports/:id', isGeneralSecretary, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const deleted = await SecretariatDailyReport.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Daily report not found.' });
    }
    return res.json({ message: 'Daily report deleted.' });
  } catch (err) {
    next(err);
  }
});

// ==================== SECRETARIAT & EXECUTIVE ATTENDANCE TRACKER (GENERAL SECRETARY ONLY) ====================

// GET /api/secretariat/attendance-tracker?date=YYYY-MM-DD&attendanceType=Secretariat|Executive
router.get('/attendance-tracker', isGeneralSecretary, async (req, res, next) => {
  try {
    const { date, attendanceType } = req.query;
    const targetDate = date
      ? normalizeUtcDate(date)
      : normalizeUtcDate(new Date().toISOString().slice(0, 10));
    const resolvedType = attendanceType === 'Executive' ? 'Executive' : 'Secretariat';

    const [members, sheet] = await Promise.all([
      SecretariatMember.find().sort({ fullName: 1 }).lean(),
      SecretariatAttendance.findOne({ date: targetDate, attendanceType: resolvedType }).lean(),
    ]);

    const recordMap = new Map();
    if (sheet && Array.isArray(sheet.records)) {
      for (const r of sheet.records) {
        recordMap.set(String(r.memberId), r.status);
      }
    }

    const rows = members.map((m) => ({
      memberId: m._id,
      fullName: m.fullName,
      designation: m.designation,
      phone: m.phone,
      status: recordMap.get(String(m._id)) || 'Present',
    }));

    const presentCount = rows.filter((r) => r.status === 'Present').length;
    const absentCount = rows.filter((r) => r.status === 'Absent').length;
    const excusedCount = rows.filter((r) => r.status === 'Excused').length;

    return res.json({
      date: formatDateYMD(targetDate),
      attendanceType: resolvedType,
      isMarked: Boolean(sheet),
      summary: {
        totalMembers: rows.length,
        presentCount,
        absentCount,
        excusedCount,
      },
      rows,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/secretariat/attendance-tracker - Save Secretariat or Executive Attendance (General Secretary Only)
router.post('/attendance-tracker', isGeneralSecretary, async (req, res, next) => {
  try {
    const { date, attendanceType, records } = req.body || {};
    if (!date) {
      return res.status(400).json({ message: 'Date is required.' });
    }
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: 'Attendance records are required.' });
    }

    const resolvedType = attendanceType === 'Executive' ? 'Executive' : 'Secretariat';
    const targetDate = normalizeUtcDate(date);
    const validStatuses = ['Present', 'Absent', 'Excused'];

    const sanitized = records
      .filter((r) => r && mongoose.Types.ObjectId.isValid(r.memberId))
      .map((r) => ({
        memberId: r.memberId,
        status: validStatuses.includes(r.status) ? r.status : 'Absent',
      }));

    if (sanitized.length === 0) {
      return res.status(400).json({ message: 'Valid attendance records are required.' });
    }

    const saved = await SecretariatAttendance.findOneAndUpdate(
      { date: targetDate, attendanceType: resolvedType },
      { $set: { date: targetDate, attendanceType: resolvedType, records: sanitized } },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    return res.status(201).json({
      message: `${resolvedType} attendance saved for ${formatDateYMD(saved.date)}.`,
      attendance: {
        ...saved,
        date: formatDateYMD(saved.date),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ==================== FINANCE ENTRIES (RBAC: FINANCE SECRETARY ONLY FOR CREATE/EDIT/DELETE) ====================

// GET /api/secretariat/finance-entries - Read financial ledger & balances (Finance Secretary, General Secretary, or read-only)
router.get('/finance-entries', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const end = endDate
      ? normalizeUtcDate(endDate)
      : normalizeUtcDate(new Date().toISOString().slice(0, 10));
    const start = startDate
      ? normalizeUtcDate(startDate)
      : normalizeUtcDate('2000-01-01');

    const [finance, events] = await Promise.all([
      computeFinanceRange(start, end),
      EventSession.find().sort({ date: -1 }).lean(),
    ]);

    return res.json({
      ...finance,
      events: events.map((ev) => ({
        _id: ev._id,
        title: ev.title,
        date: formatDateYMD(ev.date),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/secretariat/finance-entries - Create Income/Expense entry (Finance Secretary Only)
router.post('/finance-entries', isFinanceSecretary, async (req, res, next) => {
  try {
    const { type, category, description, amount, date, eventId } = req.body || {};
    if (!['Income', 'Expense'].includes(type)) {
      return res.status(400).json({ message: 'Type must be Income or Expense.' });
    }
    if (!category || !String(category).trim()) {
      return res.status(400).json({ message: 'Category is required.' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ message: 'Description is required.' });
    }
    const numAmount = Number(amount);
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0.' });
    }
    const entryDate = date
      ? normalizeUtcDate(date)
      : normalizeUtcDate(new Date().toISOString().slice(0, 10));
    if (!entryDate) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const created = await FinanceEntry.create({
      type,
      category: String(category).trim(),
      description: String(description).trim(),
      amount: numAmount,
      date: entryDate,
      eventId: eventId && mongoose.Types.ObjectId.isValid(eventId) ? eventId : null,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: `${type} entry of ₹${numAmount} saved.`,
      entry: {
        ...created.toObject(),
        date: formatDateYMD(created.date),
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/secretariat/finance-entries/:id - Edit Income/Expense entry (Finance Secretary Only)
router.put('/finance-entries/:id', isFinanceSecretary, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid finance entry ID.' });
    }

    const entry = await FinanceEntry.findById(id);
    if (!entry) {
      return res.status(404).json({ message: 'Finance entry not found.' });
    }

    const { type, category, description, amount, date, eventId } = req.body || {};
    if (type !== undefined) {
      if (!['Income', 'Expense'].includes(type)) {
        return res.status(400).json({ message: 'Type must be Income or Expense.' });
      }
      entry.type = type;
    }
    if (category !== undefined) entry.category = String(category).trim();
    if (description !== undefined) entry.description = String(description).trim();
    if (amount !== undefined) {
      const numAmount = Number(amount);
      if (Number.isNaN(numAmount) || numAmount <= 0) {
        return res.status(400).json({ message: 'Amount must be greater than 0.' });
      }
      entry.amount = numAmount;
    }
    if (date !== undefined) {
      const d = normalizeUtcDate(date);
      if (d) entry.date = d;
    }
    if (eventId !== undefined) {
      entry.eventId = eventId && mongoose.Types.ObjectId.isValid(eventId) ? eventId : null;
    }
    entry.updatedBy = req.user._id;

    await entry.save();
    return res.json({
      message: 'Finance entry updated successfully.',
      entry: {
        ...entry.toObject(),
        date: formatDateYMD(entry.date),
      },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/secretariat/finance-entries/:id - Delete Income/Expense entry (Finance Secretary Only)
router.delete('/finance-entries/:id', isFinanceSecretary, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid finance entry ID.' });
    }

    const deleted = await FinanceEntry.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Finance entry not found.' });
    }
    return res.json({ message: 'Finance entry deleted.' });
  } catch (err) {
    next(err);
  }
});

// ==================== UNIFIED AI-FORMATTED REPORT GENERATION (DAILY, COMBINED, 6-MONTH, 12-MONTH) ====================

// GET /api/secretariat/reports/generate
router.get('/reports/generate', async (req, res, next) => {
  try {
    const {
      reportType = 'combined',
      date = new Date().toISOString().slice(0, 10),
      includeFinance = 'true',
    } = req.query;

    const anchorDate = normalizeUtcDate(date) || normalizeUtcDate(new Date().toISOString().slice(0, 10));
    const shouldIncludeFinance = includeFinance !== 'false';

    let startDate = anchorDate;
    const endDate = anchorDate;
    let isSingleDay = true;
    let reportLabel = 'Combined Daily + Attendance Report';

    if (reportType === 'daily') {
      reportLabel = 'Daily Activity Report';
    } else if (reportType === '6month') {
      isSingleDay = false;
      startDate = new Date(anchorDate);
      startDate.setUTCMonth(startDate.getUTCMonth() - 6);
      reportLabel = '6-Month Consolidated Report';
    } else if (reportType === '12month') {
      isSingleDay = false;
      startDate = new Date(anchorDate);
      startDate.setUTCMonth(startDate.getUTCMonth() - 12);
      reportLabel = '12-Month Annual Consolidated Report';
    }

    const startYMD = formatDateYMD(startDate);
    const endYMD = formatDateYMD(endDate);
    const dateLabel = isSingleDay ? endYMD : `${startYMD} to ${endYMD}`;

    const [dailyDocs, members, attendanceSheets, finance] = await Promise.all([
      SecretariatDailyReport.find({ date: { $gte: startDate, $lte: endDate } })
        .populate('memberId', 'fullName designation')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      SecretariatMember.find().sort({ fullName: 1 }).lean(),
      SecretariatAttendance.find({ date: { $gte: startDate, $lte: endDate } })
        .sort({ date: -1 })
        .lean(),
      shouldIncludeFinance ? computeFinanceRange(startDate, endDate) : Promise.resolve(null),
    ]);

    const membersMap = new Map(members.map((m) => [String(m._id), m]));

    const secretariatSheets = attendanceSheets.filter(
      (s) => (s.attendanceType || 'Secretariat') === 'Secretariat'
    );
    const executiveSheets = attendanceSheets.filter((s) => s.attendanceType === 'Executive');

    const attendance = {
      secretariat: summarizeAttendanceSheets(secretariatSheets, membersMap, isSingleDay),
      executive: summarizeAttendanceSheets(executiveSheets, membersMap, isSingleDay),
    };

    const dailyReports = dailyDocs.map((r) => ({
      _id: r._id,
      date: formatDateYMD(r.date),
      title: r.title,
      summary: r.summary || '',
      decisions: r.decisions || '',
      remarks: r.remarks || '',
      authorName: r.memberId?.fullName || 'General Secretary',
      authorDesignation: r.memberId?.designation || 'General Secretary',
    }));

    const aiFormatted = buildDeterministicAIReport({
      reportType: reportLabel,
      dateLabel,
      dailyReports,
      attendance,
      finance,
      includeFinance: shouldIncludeFinance,
    });

    return res.json({
      reportType,
      reportLabel,
      dateLabel,
      startDate: startYMD,
      endDate: endYMD,
      includeFinance: shouldIncludeFinance,
      dailyReports,
      attendance,
      finance,
      aiFormatted,
    });
  } catch (err) {
    next(err);
  }
});

// ==================== LEGACY COMPATIBILITY ROUTES (VIEW-ONLY / EXISTING) ====================

router.get('/all-daily-reports', async (req, res, next) => {
  try {
    const [reports, members] = await Promise.all([
      SecretariatDailyReport.find()
        .populate('memberId', 'fullName designation phone')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      SecretariatMember.find().select('fullName designation').sort({ fullName: 1 }).lean(),
    ]);
    return res.json({
      reports: reports.map((r) => ({
        ...r,
        date: formatDateYMD(r.date),
        memberName: r.memberId?.fullName || 'General Secretary',
        memberDesignation: r.memberId?.designation || '',
      })),
      members,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/gs-summary', async (req, res, next) => {
  try {
    const [secretariatEventsCount, executiveEventsCount, members, sheets, secretariatEvents, reports] =
      await Promise.all([
        EventSession.countDocuments({ category: 'Secretariat' }),
        EventSession.countDocuments({ category: 'Executive' }),
        SecretariatMember.find().sort({ fullName: 1 }).lean(),
        SecretariatAttendance.find().lean(),
        EventSession.find({ category: 'Secretariat' }).sort({ date: -1 }).lean(),
        SecretariatMeetingReport.find().sort({ meetingDate: -1, createdAt: -1 }).lean(),
      ]);

    const memberAttendance = members.map((m) => {
      let secPresent = 0;
      let secTotal = 0;
      let execPresent = 0;
      let execTotal = 0;
      for (const s of sheets) {
        const rec = (s.records || []).find((r) => String(r.memberId) === String(m._id));
        if (!rec) continue;
        if (s.attendanceType === 'Executive') {
          execTotal += 1;
          if (rec.status === 'Present') execPresent += 1;
        } else {
          secTotal += 1;
          if (rec.status === 'Present') secPresent += 1;
        }
      }
      return {
        memberId: m._id,
        fullName: m.fullName,
        designation: m.designation,
        secretariatPresent: secPresent,
        secretariatTotal: secTotal,
        executivePresent: execPresent,
        executiveTotal: execTotal,
      };
    });

    return res.json({
      secretariatEventsCount,
      executiveEventsCount,
      secretariatEvents: secretariatEvents.map((e) => ({
        _id: e._id,
        title: e.title,
        date: formatDateYMD(e.date),
      })),
      memberAttendance,
      reports: reports.map((r) => ({
        ...r,
        meetingDate: formatDateYMD(r.meetingDate),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/finance', async (req, res, next) => {
  try {
    const [events, entries] = await Promise.all([
      EventSession.find().sort({ date: -1 }).lean(),
      EventFinance.find().populate('eventId', 'title date category').sort({ date: -1, createdAt: -1 }).lean(),
    ]);
    return res.json({
      events: events.map((ev) => ({
        _id: ev._id,
        title: ev.title,
        date: formatDateYMD(ev.date),
        category: ev.category || 'General',
      })),
      entries,
      eventSummaries: [],
      overall: { totalCredit: 0, totalDebit: 0, netBalance: 0 },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
