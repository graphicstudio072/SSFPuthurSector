const express = require('express');
const mongoose = require('mongoose');
const SecretariatMember = require('../models/SecretariatMember');
const SecretariatAttendance = require('../models/SecretariatAttendance');
const SecretariatDailyReport = require('../models/SecretariatDailyReport');
const EventSession = require('../models/EventSession');
const EventFinance = require('../models/EventFinance');
const SecretariatMeetingReport = require('../models/SecretariatMeetingReport');
const { verifyToken, isSecretariatMember } = require('../middleware/auth');
const { formatDateYMD, normalizeUtcDate } = require('../utils/dateUtils');

const router = express.Router();

router.use(verifyToken, isSecretariatMember);

async function getCurrentMember(req) {
  return SecretariatMember.findOne({ userId: req.user._id }).lean();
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

// ==================== DAILY REPORTS (ALL SECRETARIAT MEMBERS) ====================

// GET /api/secretariat/daily-reports - Current member's daily reports (optional date/startDate/endDate)
router.get('/daily-reports', async (req, res, next) => {
  try {
    const member = await getCurrentMember(req);
    if (!member) {
      return res.status(404).json({ message: 'Secretariat Member profile not found.' });
    }

    const { date, startDate, endDate } = req.query;
    const filter = { memberId: member._id };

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
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return res.json({
      reports: reports.map((r) => ({
        ...r,
        date: formatDateYMD(r.date),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/secretariat/daily-reports - Create a new daily report
router.post('/daily-reports', async (req, res, next) => {
  try {
    const member = await getCurrentMember(req);
    if (!member) {
      return res.status(404).json({ message: 'Secretariat Member profile not found.' });
    }

    const { date, title, summary, figures, statuses, tables } = req.body || {};
    if (!date || !title || !String(title).trim()) {
      return res.status(400).json({ message: 'Report date and title are required.' });
    }

    const normalizedDate = normalizeUtcDate(date);
    if (!normalizedDate) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const cleanFigures = Array.isArray(figures)
      ? figures
          .filter((f) => f && String(f.label || '').trim())
          .map((f) => ({ label: String(f.label).trim(), count: Number(f.count) || 0 }))
      : [];

    const cleanStatuses = Array.isArray(statuses)
      ? statuses
          .filter((s) => s && String(s.label || '').trim())
          .map((s) => ({
            label: String(s.label).trim(),
            status: ['Completed', 'Pending', 'In Progress'].includes(s.status)
              ? s.status
              : 'Pending',
          }))
      : [];

    const cleanTables = Array.isArray(tables)
      ? tables
          .filter((t) => t && Array.isArray(t.headers))
          .map((t) => ({
            title: String(t.title || '').trim(),
            headers: t.headers.map((h) => String(h || '')),
            rows: Array.isArray(t.rows)
              ? t.rows.map((row) => (Array.isArray(row) ? row.map((c) => String(c || '')) : []))
              : [],
          }))
      : [];

    const created = await SecretariatDailyReport.create({
      memberId: member._id,
      date: normalizedDate,
      title: String(title).trim(),
      summary: summary ? String(summary).trim() : '',
      figures: cleanFigures,
      statuses: cleanStatuses,
      tables: cleanTables,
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

// PUT /api/secretariat/daily-reports/:id - Update own daily report
router.put('/daily-reports/:id', async (req, res, next) => {
  try {
    const member = await getCurrentMember(req);
    if (!member) {
      return res.status(404).json({ message: 'Secretariat Member profile not found.' });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const report = await SecretariatDailyReport.findOne({ _id: id, memberId: member._id });
    if (!report) {
      return res.status(404).json({ message: 'Daily report not found.' });
    }

    const { date, title, summary, figures, statuses, tables } = req.body || {};
    if (date) {
      const d = normalizeUtcDate(date);
      if (d) report.date = d;
    }
    if (title !== undefined) report.title = String(title).trim();
    if (summary !== undefined) report.summary = String(summary).trim();
    if (Array.isArray(figures)) {
      report.figures = figures
        .filter((f) => f && String(f.label || '').trim())
        .map((f) => ({ label: String(f.label).trim(), count: Number(f.count) || 0 }));
    }
    if (Array.isArray(statuses)) {
      report.statuses = statuses
        .filter((s) => s && String(s.label || '').trim())
        .map((s) => ({
          label: String(s.label).trim(),
          status: ['Completed', 'Pending', 'In Progress'].includes(s.status)
            ? s.status
            : 'Pending',
        }));
    }
    if (Array.isArray(tables)) {
      report.tables = tables
        .filter((t) => t && Array.isArray(t.headers))
        .map((t) => ({
          title: String(t.title || '').trim(),
          headers: t.headers.map((h) => String(h || '')),
          rows: Array.isArray(t.rows)
            ? t.rows.map((row) => (Array.isArray(row) ? row.map((c) => String(c || '')) : []))
            : [],
        }));
    }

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

// DELETE /api/secretariat/daily-reports/:id - Delete own daily report
router.delete('/daily-reports/:id', async (req, res, next) => {
  try {
    const member = await getCurrentMember(req);
    if (!member) {
      return res.status(404).json({ message: 'Secretariat Member profile not found.' });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }

    const deleted = await SecretariatDailyReport.findOneAndDelete({ _id: id, memberId: member._id });
    if (!deleted) {
      return res.status(404).json({ message: 'Daily report not found.' });
    }

    return res.json({ message: 'Daily report deleted.' });
  } catch (err) {
    next(err);
  }
});

// ==================== PRESIDENT & GENERAL SECRETARY: VIEW ALL DAILY REPORTS ====================

// GET /api/secretariat/all-daily-reports - View daily reports submitted by all secretariat members
router.get('/all-daily-reports', async (req, res, next) => {
  try {
    const current = await getCurrentMember(req);
    if (!current || !['President', 'General Secretary'].includes(current.designation)) {
      return res.status(403).json({
        message: 'Forbidden: Only President and General Secretary can view all secretariat daily reports.',
      });
    }

    const { memberId, date, search } = req.query;
    const filter = {};

    if (memberId && memberId !== 'all' && mongoose.Types.ObjectId.isValid(memberId)) {
      filter.memberId = memberId;
    }
    if (date) {
      const exact = normalizeUtcDate(date);
      if (exact) filter.date = exact;
    }

    const [reports, members] = await Promise.all([
      SecretariatDailyReport.find(filter)
        .populate('memberId', 'fullName designation phone')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      SecretariatMember.find().select('fullName designation').sort({ fullName: 1 }).lean(),
    ]);

    let formatted = reports.map((r) => ({
      ...r,
      date: formatDateYMD(r.date),
      memberName: r.memberId?.fullName || 'Unknown Member',
      memberDesignation: r.memberId?.designation || '',
    }));

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      formatted = formatted.filter(
        (r) =>
          r.memberName.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.memberDesignation.toLowerCase().includes(q)
      );
    }

    return res.json({
      reports: formatted,
      members,
    });
  } catch (err) {
    next(err);
  }
});

// ==================== EXECUTIVE SECRETARY: EVENT-WISE FINANCIAL MANAGEMENT ====================

// GET /api/secretariat/finance - List events, financial entries, per-event totals & overall net balance
router.get('/finance', async (req, res, next) => {
  try {
    const current = await getCurrentMember(req);
    if (!current || current.designation !== 'Executive Secretary') {
      return res.status(403).json({
        message: 'Forbidden: Only Executive Secretary can access Financial Management.',
      });
    }

    const [events, entries] = await Promise.all([
      EventSession.find().sort({ date: -1 }).lean(),
      EventFinance.find().populate('eventId', 'title date category').sort({ date: -1, createdAt: -1 }).lean(),
    ]);

    const perEventMap = new Map();
    for (const ev of events) {
      perEventMap.set(String(ev._id), {
        eventId: ev._id,
        eventTitle: ev.title,
        eventDate: formatDateYMD(ev.date),
        category: ev.category || 'General',
        totalCredit: 0,
        totalDebit: 0,
        balance: 0,
        entryCount: 0,
      });
    }

    let overallCredit = 0;
    let overallDebit = 0;

    const formattedEntries = entries.map((e) => {
      const evId = String(e.eventId?._id || e.eventId);
      const amt = Number(e.amount) || 0;
      if (e.type === 'Credit') overallCredit += amt;
      else overallDebit += amt;

      if (perEventMap.has(evId)) {
        const bucket = perEventMap.get(evId);
        if (e.type === 'Credit') bucket.totalCredit += amt;
        else bucket.totalDebit += amt;
        bucket.balance = bucket.totalCredit - bucket.totalDebit;
        bucket.entryCount += 1;
      }

      return {
        _id: e._id,
        eventId: evId,
        eventTitle: e.eventId?.title || 'Event',
        type: e.type,
        amount: amt,
        description: e.description,
        date: formatDateYMD(e.date),
        createdAt: e.createdAt,
      };
    });

    return res.json({
      events: events.map((ev) => ({
        _id: ev._id,
        title: ev.title,
        date: formatDateYMD(ev.date),
        category: ev.category || 'General',
      })),
      entries: formattedEntries,
      eventSummaries: Array.from(perEventMap.values()),
      overall: {
        totalCredit: overallCredit,
        totalDebit: overallDebit,
        netBalance: overallCredit - overallDebit,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/secretariat/finance - Add Credit/Debit financial entry for an event
router.post('/finance', async (req, res, next) => {
  try {
    const current = await getCurrentMember(req);
    if (!current || current.designation !== 'Executive Secretary') {
      return res.status(403).json({
        message: 'Forbidden: Only Executive Secretary can add financial entries.',
      });
    }

    const { eventId, type, amount, description, date } = req.body || {};
    if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: 'Please select a valid event.' });
    }
    if (!['Credit', 'Debit'].includes(type)) {
      return res.status(400).json({ message: 'Type must be Credit or Debit.' });
    }
    const numAmount = Number(amount);
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0.' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ message: 'Description is required.' });
    }
    const entryDate = date ? normalizeUtcDate(date) : normalizeUtcDate(new Date().toISOString().slice(0, 10));
    if (!entryDate) {
      return res.status(400).json({ message: 'Invalid date format.' });
    }

    const created = await EventFinance.create({
      eventId,
      type,
      amount: numAmount,
      description: String(description).trim(),
      date: entryDate,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: `${type} entry of ₹${numAmount} added.`,
      entry: created,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/secretariat/finance/:id - Delete financial entry
router.delete('/finance/:id', async (req, res, next) => {
  try {
    const current = await getCurrentMember(req);
    if (!current || current.designation !== 'Executive Secretary') {
      return res.status(403).json({
        message: 'Forbidden: Only Executive Secretary can delete financial entries.',
      });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid entry ID.' });
    }
    const deleted = await EventFinance.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Financial entry not found.' });
    }
    return res.json({ message: 'Financial entry deleted.' });
  } catch (err) {
    next(err);
  }
});

// ==================== GENERAL SECRETARY: EVENTS COUNT, SEPARATE ATTENDANCE & MEETING REPORTS ====================

// GET /api/secretariat/gs-summary - Pull Secretariat/Executive event counts & separate attendance
router.get('/gs-summary', async (req, res, next) => {
  try {
    const current = await getCurrentMember(req);
    if (!current || current.designation !== 'General Secretary') {
      return res.status(403).json({
        message: 'Forbidden: Only General Secretary can access this summary.',
      });
    }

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
        const type = s.attendanceType || 'Secretariat';
        if (type === 'Executive') {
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

// POST /api/secretariat/meeting-reports - General Secretary writes/saves a Secretariat meeting report
router.post('/meeting-reports', async (req, res, next) => {
  try {
    const current = await getCurrentMember(req);
    if (!current || current.designation !== 'General Secretary') {
      return res.status(403).json({
        message: 'Forbidden: Only General Secretary can save meeting reports.',
      });
    }

    const {
      eventId,
      meetingTitle,
      meetingDate,
      secretariatEventsCount,
      executiveEventsCount,
      reportContent,
      decisions,
      attendanceSnapshot,
    } = req.body || {};

    if (!meetingTitle || !String(meetingTitle).trim() || !meetingDate) {
      return res.status(400).json({ message: 'Meeting title and date are required.' });
    }

    const normalizedDate = normalizeUtcDate(meetingDate);
    if (!normalizedDate) {
      return res.status(400).json({ message: 'Invalid meeting date format.' });
    }

    const created = await SecretariatMeetingReport.create({
      eventId: eventId && mongoose.Types.ObjectId.isValid(eventId) ? eventId : null,
      meetingTitle: String(meetingTitle).trim(),
      meetingDate: normalizedDate,
      secretariatEventsCount: Number(secretariatEventsCount) || 0,
      executiveEventsCount: Number(executiveEventsCount) || 0,
      reportContent: reportContent ? String(reportContent).trim() : '',
      decisions: decisions ? String(decisions).trim() : '',
      attendanceSnapshot: Array.isArray(attendanceSnapshot) ? attendanceSnapshot : [],
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: 'Secretariat meeting report saved.',
      report: {
        ...created.toObject(),
        meetingDate: formatDateYMD(created.meetingDate),
      },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/secretariat/meeting-reports/:id
router.delete('/meeting-reports/:id', async (req, res, next) => {
  try {
    const current = await getCurrentMember(req);
    if (!current || current.designation !== 'General Secretary') {
      return res.status(403).json({
        message: 'Forbidden: Only General Secretary can delete meeting reports.',
      });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid report ID.' });
    }
    const deleted = await SecretariatMeetingReport.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Meeting report not found.' });
    }
    return res.json({ message: 'Meeting report deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
