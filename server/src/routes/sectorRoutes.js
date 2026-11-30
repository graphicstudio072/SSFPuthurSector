const express = require('express');
const mongoose = require('mongoose');
const Unit = require('../models/Unit');
const User = require('../models/User');
const Candidate = require('../models/Candidate');
const EventSession = require('../models/EventSession');
const Attendance = require('../models/Attendance');
const { verifyToken, blockUnitAdminMutations, isSectorAdmin } = require('../middleware/auth');
const { normalizeUtcDate, formatDateYMD } = require('../utils/dateUtils');

const router = express.Router();

// Strictly enforce authentication + block Unit Admin mutations + require Sector Admin
router.use(verifyToken, blockUnitAdminMutations, isSectorAdmin);

// GET /api/sector/dashboard - Master analytics across all units
router.get('/dashboard', async (req, res, next) => {
  try {
    const [units, candidates, attendances, events] = await Promise.all([
      Unit.find().sort({ unitName: 1 }).lean(),
      Candidate.find().lean(),
      Attendance.find().populate('unitId', 'unitName unitCode').sort({ date: -1, createdAt: -1 }).lean(),
      EventSession.find().lean(),
    ]);

    const candidatesByUnit = new Map();
    for (const c of candidates) {
      const uid = String(c.unitId);
      candidatesByUnit.set(uid, (candidatesByUnit.get(uid) || 0) + 1);
    }

    const statsByUnit = new Map();
    for (const u of units) {
      statsByUnit.set(String(u._id), {
        unitId: u._id,
        unitName: u.unitName,
        unitCode: u.unitCode,
        candidateCount: candidatesByUnit.get(String(u._id)) || 0,
        sessionsCount: 0,
        presentCount: 0,
        absentCount: 0,
        totalMarks: 0,
        attendancePercentage: 0,
      });
    }

    let totalPresentMarks = 0;
    let totalMarks = 0;

    for (const sheet of attendances) {
      const uid = sheet.unitId ? String(sheet.unitId._id || sheet.unitId) : null;
      const present = sheet.records.filter((r) => r.status === 'Present').length;
      const absent = sheet.records.filter((r) => r.status === 'Absent').length;
      const count = present + absent;

      totalPresentMarks += present;
      totalMarks += count;

      if (uid && statsByUnit.has(uid)) {
        const entry = statsByUnit.get(uid);
        entry.sessionsCount += 1;
        entry.presentCount += present;
        entry.absentCount += absent;
        entry.totalMarks += count;
      }
    }

    const unitBreakdown = Array.from(statsByUnit.values()).map((entry) => ({
      ...entry,
      attendancePercentage:
        entry.totalMarks > 0 ? Math.round((entry.presentCount / entry.totalMarks) * 100) : 0,
    }));

    const overallAttendancePercentage =
      totalMarks > 0 ? Math.round((totalPresentMarks / totalMarks) * 100) : 0;

    const recentEvents = attendances.slice(0, 6).map((sheet) => {
      const presentCount = sheet.records.filter((r) => r.status === 'Present').length;
      const absentCount = sheet.records.filter((r) => r.status === 'Absent').length;
      return {
        _id: sheet._id,
        eventId: sheet.eventId || null,
        eventName: sheet.eventName,
        date: formatDateYMD(sheet.date),
        unitName: sheet.unitId?.unitName || 'Unknown Unit',
        unitCode: sheet.unitId?.unitCode || '',
        presentCount,
        absentCount,
        totalCount: presentCount + absentCount,
      };
    });

    return res.json({
      stats: {
        totalUnits: units.length,
        totalCandidates: candidates.length,
        totalAttendanceSessions: attendances.length,
        activeEventsCount: events.filter((e) => e.isActive).length,
        overallAttendancePercentage,
        totalPresentMarks,
        totalMarks,
      },
      unitBreakdown,
      recentEvents,
    });
  } catch (err) {
    next(err);
  }
});

// ==================== UNITS ====================

// GET /api/sector/units - List all units with candidate count & unit admin username
router.get('/units', async (req, res, next) => {
  try {
    const [units, unitAdmins, candidateCounts] = await Promise.all([
      Unit.find().sort({ unitName: 1 }).lean(),
      User.find({ role: 'unit_admin' }).select('username unitId createdAt').lean(),
      Candidate.aggregate([{ $group: { _id: '$unitId', count: { $sum: 1 } } }]),
    ]);

    const adminMap = new Map();
    for (const admin of unitAdmins) {
      if (admin.unitId) {
        adminMap.set(String(admin.unitId), {
          id: admin._id,
          username: admin.username,
        });
      }
    }

    const countMap = new Map();
    for (const item of candidateCounts) {
      countMap.set(String(item._id), item.count);
    }

    const result = units.map((u) => ({
      ...u,
      candidateCount: countMap.get(String(u._id)) || 0,
      unitAdmin: adminMap.get(String(u._id)) || null,
    }));

    return res.json({ units: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/sector/units - Create a new unit and optionally its Unit Admin credentials
router.post('/units', async (req, res, next) => {
  try {
    const { unitName, unitCode, adminUsername, adminPassword } = req.body || {};

    if (!unitName || !String(unitName).trim()) {
      return res.status(400).json({ message: 'Unit name is required.' });
    }

    const cleanCode = unitCode ? String(unitCode).trim().toUpperCase() : '';
    if (cleanCode) {
      const existingUnit = await Unit.findOne({ unitCode: cleanCode });
      if (existingUnit) {
        return res.status(409).json({ message: `Unit code "${cleanCode}" already exists.` });
      }
    }

    const hasAdminCreds = Boolean(adminUsername && adminPassword);
    if ((adminUsername && !adminPassword) || (!adminUsername && adminPassword)) {
      return res.status(400).json({
        message: 'Provide both Unit Admin username and password, or leave both empty.',
      });
    }

    let cleanUsername = null;
    if (hasAdminCreds) {
      cleanUsername = String(adminUsername).trim().toLowerCase();
      if (String(adminPassword).length < 4) {
        return res.status(400).json({ message: 'Admin password must be at least 4 characters.' });
      }
      const existingUser = await User.findOne({ username: cleanUsername });
      if (existingUser) {
        return res.status(409).json({ message: `Username "${cleanUsername}" is already taken.` });
      }
    }

    const unit = await Unit.create({
      unitName: String(unitName).trim(),
      unitCode: cleanCode,
    });

    let unitAdmin = null;
    if (hasAdminCreds) {
      const createdUser = await User.create({
        username: cleanUsername,
        password: String(adminPassword),
        role: 'unit_admin',
        unitId: unit._id,
      });
      unitAdmin = { id: createdUser._id, username: createdUser.username };
    }

    return res.status(201).json({
      unit: {
        ...unit.toObject(),
        candidateCount: 0,
        unitAdmin,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/sector/units/:id - Update unit details and/or Unit Admin credentials
router.put('/units/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid unit ID.' });
    }

    const unit = await Unit.findById(id);
    if (!unit) {
      return res.status(404).json({ message: 'Unit not found.' });
    }

    const { unitName, unitCode, adminUsername, adminPassword } = req.body || {};

    if (unitCode) {
      const cleanCode = String(unitCode).trim().toUpperCase();
      const duplicate = await Unit.findOne({ unitCode: cleanCode, _id: { $ne: id } });
      if (duplicate) {
        return res.status(409).json({ message: `Unit code "${cleanCode}" is already in use.` });
      }
      unit.unitCode = cleanCode;
    }

    if (unitName) {
      unit.unitName = String(unitName).trim();
    }

    await unit.save();

    let existingAdmin = await User.findOne({ unitId: unit._id, role: 'unit_admin' });
    if (adminUsername || adminPassword) {
      if (existingAdmin) {
        if (adminUsername) {
          const cleanUsername = String(adminUsername).trim().toLowerCase();
          const duplicateUser = await User.findOne({
            username: cleanUsername,
            _id: { $ne: existingAdmin._id },
          });
          if (duplicateUser) {
            return res.status(409).json({ message: `Username "${cleanUsername}" is already taken.` });
          }
          existingAdmin.username = cleanUsername;
        }
        if (adminPassword) {
          if (String(adminPassword).length < 4) {
            return res.status(400).json({ message: 'Password must be at least 4 characters.' });
          }
          existingAdmin.password = String(adminPassword);
        }
        await existingAdmin.save();
      } else {
        if (!adminUsername || !adminPassword) {
          return res.status(400).json({
            message: 'Both username and password are required to create a new Unit Admin.',
          });
        }
        const cleanUsername = String(adminUsername).trim().toLowerCase();
        const duplicateUser = await User.findOne({ username: cleanUsername });
        if (duplicateUser) {
          return res.status(409).json({ message: `Username "${cleanUsername}" is already taken.` });
        }
        if (String(adminPassword).length < 4) {
          return res.status(400).json({ message: 'Password must be at least 4 characters.' });
        }
        existingAdmin = await User.create({
          username: cleanUsername,
          password: String(adminPassword),
          role: 'unit_admin',
          unitId: unit._id,
        });
      }
    }

    const candidateCount = await Candidate.countDocuments({ unitId: unit._id });

    return res.json({
      unit: {
        ...unit.toObject(),
        candidateCount,
        unitAdmin: existingAdmin
          ? { id: existingAdmin._id, username: existingAdmin.username }
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sector/units/:id - Delete unit and cascade its admin, candidates, and attendance
router.delete('/units/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid unit ID.' });
    }

    const unit = await Unit.findByIdAndDelete(id);
    if (!unit) {
      return res.status(404).json({ message: 'Unit not found.' });
    }

    await Promise.all([
      User.deleteMany({ unitId: id, role: 'unit_admin' }),
      Candidate.deleteMany({ unitId: id }),
      Attendance.deleteMany({ unitId: id }),
    ]);

    return res.json({ message: 'Unit and associated records deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

// ==================== CANDIDATES ====================

// GET /api/sector/candidates - List candidates with optional unitId and search filters
router.get('/candidates', async (req, res, next) => {
  try {
    const { unitId, search } = req.query;
    const filter = {};

    if (unitId && unitId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(unitId)) {
        return res.status(400).json({ message: 'Invalid unitId filter.' });
      }
      filter.unitId = unitId;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ name: regex }, { phone: regex }, { designation: regex }];
    }

    const candidates = await Candidate.find(filter)
      .populate('unitId', 'unitName unitCode')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ candidates });
  } catch (err) {
    next(err);
  }
});

// POST /api/sector/candidates - Register a new candidate under a unit
router.post('/candidates', async (req, res, next) => {
  try {
    const { name, phone, designation, unitId } = req.body || {};
    if (!name || !phone || !designation || !unitId) {
      return res.status(400).json({
        message: 'Name, phone, designation, and unit are all required.',
      });
    }
    if (!Candidate.DESIGNATIONS.includes(String(designation).trim())) {
      return res.status(400).json({ message: 'Please select a valid designation from the list.' });
    }
    if (!mongoose.Types.ObjectId.isValid(unitId)) {
      return res.status(400).json({ message: 'Invalid unit ID.' });
    }

    const unit = await Unit.findById(unitId);
    if (!unit) {
      return res.status(404).json({ message: 'Selected unit does not exist.' });
    }

    const candidate = await Candidate.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      designation: String(designation).trim(),
      unitId,
    });

    const populated = await Candidate.findById(candidate._id)
      .populate('unitId', 'unitName unitCode')
      .lean();

    return res.status(201).json({ candidate: populated });
  } catch (err) {
    next(err);
  }
});

// PUT /api/sector/candidates/:id - Update candidate details
router.put('/candidates/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid candidate ID.' });
    }

    const { name, phone, designation, unitId } = req.body || {};
    const update = {};
    if (name !== undefined) update.name = String(name).trim();
    if (phone !== undefined) update.phone = String(phone).trim();
    if (designation !== undefined) {
      const cleanDesignation = String(designation).trim();
      if (!Candidate.DESIGNATIONS.includes(cleanDesignation)) {
        return res.status(400).json({ message: 'Please select a valid designation from the list.' });
      }
      update.designation = cleanDesignation;
    }
    if (unitId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(unitId)) {
        return res.status(400).json({ message: 'Invalid unit ID.' });
      }
      const unitExists = await Unit.exists({ _id: unitId });
      if (!unitExists) {
        return res.status(404).json({ message: 'Target unit not found.' });
      }
      update.unitId = unitId;
    }

    const candidate = await Candidate.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    })
      .populate('unitId', 'unitName unitCode')
      .lean();

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    return res.json({ candidate });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sector/candidates/:id - Delete candidate and clean attendance references
router.delete('/candidates/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid candidate ID.' });
    }

    const candidate = await Candidate.findByIdAndDelete(id);
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }

    await Attendance.updateMany(
      { 'records.candidateId': id },
      { $pull: { records: { candidateId: id } } }
    );

    return res.json({ message: 'Candidate deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

// ==================== EVENT / SESSION MANAGEMENT ====================

// GET /api/sector/events - List created events/sessions (optionally activeOnly=true)
router.get('/events', async (req, res, next) => {
  try {
    const { activeOnly } = req.query;
    const filter = activeOnly === 'true' ? { isActive: true } : {};

    const [events, attendanceCounts] = await Promise.all([
      EventSession.find(filter).sort({ date: -1, createdAt: -1 }).lean(),
      Attendance.aggregate([
        { $match: { eventId: { $ne: null } } },
        { $group: { _id: '$eventId', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map();
    for (const item of attendanceCounts) {
      countMap.set(String(item._id), item.count);
    }

    const formatted = events.map((ev) => ({
      _id: ev._id,
      title: ev.title,
      date: formatDateYMD(ev.date),
      isActive: ev.isActive,
      description: ev.description || '',
      markedUnitsCount: countMap.get(String(ev._id)) || 0,
      createdAt: ev.createdAt,
    }));

    return res.json({ events: formatted });
  } catch (err) {
    next(err);
  }
});

// POST /api/sector/events - Create a new session/program/event
router.post('/events', async (req, res, next) => {
  try {
    const { title, date, isActive, description } = req.body || {};
    if (!title || !date) {
      return res.status(400).json({ message: 'Event/Session title and date are required.' });
    }

    const normalizedDate = normalizeUtcDate(date);
    if (!normalizedDate) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const cleanTitle = String(title).trim();
    const duplicate = await EventSession.findOne({ title: cleanTitle, date: normalizedDate });
    if (duplicate) {
      return res.status(409).json({
        message: `Session "${cleanTitle}" on ${formatDateYMD(normalizedDate)} already exists.`,
      });
    }

    const created = await EventSession.create({
      title: cleanTitle,
      date: normalizedDate,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      description: description ? String(description).trim() : '',
    });

    return res.status(201).json({
      event: {
        _id: created._id,
        title: created.title,
        date: formatDateYMD(created.date),
        isActive: created.isActive,
        description: created.description || '',
        markedUnitsCount: 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/sector/events/:id - Update event/session details or toggle active status
router.put('/events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid event ID.' });
    }

    const ev = await EventSession.findById(id);
    if (!ev) {
      return res.status(404).json({ message: 'Event/Session not found.' });
    }

    const { title, date, isActive, description } = req.body || {};
    if (title !== undefined) ev.title = String(title).trim();
    if (date !== undefined) {
      const normalizedDate = normalizeUtcDate(date);
      if (!normalizedDate) {
        return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
      }
      ev.date = normalizedDate;
    }
    if (isActive !== undefined) ev.isActive = Boolean(isActive);
    if (description !== undefined) ev.description = String(description).trim();

    await ev.save();

    // Keep linked attendance records synchronized with updated event title/date
    await Attendance.updateMany(
      { eventId: ev._id },
      { $set: { eventName: ev.title, date: ev.date } }
    );

    const markedUnitsCount = await Attendance.countDocuments({ eventId: ev._id });

    return res.json({
      event: {
        _id: ev._id,
        title: ev.title,
        date: formatDateYMD(ev.date),
        isActive: ev.isActive,
        description: ev.description || '',
        markedUnitsCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sector/events/:id - Delete an event/session and its linked attendance sheets
router.delete('/events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid event ID.' });
    }

    const deleted = await EventSession.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Event/Session not found.' });
    }

    await Attendance.deleteMany({ eventId: id });

    return res.json({ message: 'Event/Session and linked attendance records deleted.' });
  } catch (err) {
    next(err);
  }
});

// ==================== ATTENDANCE ====================

// GET /api/sector/attendance/sheet - Load unit candidates + existing attendance for marking
router.get('/attendance/sheet', async (req, res, next) => {
  try {
    const { unitId, eventId, eventName, date } = req.query;
    if (!unitId || !mongoose.Types.ObjectId.isValid(unitId)) {
      return res.status(400).json({ message: 'Valid unitId is required.' });
    }

    const candidates = await Candidate.find({ unitId }).sort({ name: 1 }).lean();

    let selectedEvent = null;
    let existingSheet = null;

    if (eventId) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({ message: 'Invalid eventId.' });
      }
      selectedEvent = await EventSession.findById(eventId).lean();
      if (!selectedEvent) {
        return res.status(404).json({ message: 'Selected event/session not found.' });
      }
      existingSheet = await Attendance.findOne({
        unitId,
        $or: [
          { eventId: selectedEvent._id },
          { eventName: selectedEvent.title, date: selectedEvent.date },
        ],
      }).lean();
    } else if (eventName && date) {
      const normalizedDate = normalizeUtcDate(date);
      if (normalizedDate) {
        existingSheet = await Attendance.findOne({
          unitId,
          eventName: String(eventName).trim(),
          date: normalizedDate,
        }).lean();
      }
    }

    const statusMap = new Map();
    if (existingSheet) {
      for (const rec of existingSheet.records) {
        statusMap.set(String(rec.candidateId), rec.status);
      }
    }

    const rows = candidates.map((c) => ({
      candidateId: c._id,
      name: c.name,
      phone: c.phone,
      designation: c.designation,
      status: statusMap.get(String(c._id)) || 'Present',
    }));

    return res.json({
      event: selectedEvent
        ? {
            _id: selectedEvent._id,
            title: selectedEvent.title,
            date: formatDateYMD(selectedEvent.date),
            isActive: selectedEvent.isActive,
          }
        : null,
      existingSheetId: existingSheet ? existingSheet._id : null,
      alreadyMarked: Boolean(existingSheet),
      rows,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/sector/attendance - Consolidated attendance reports with unit/event/date filters
router.get('/attendance', async (req, res, next) => {
  try {
    const { unitId, eventId, eventName, date, startDate, endDate } = req.query;
    const filter = {};

    if (unitId && unitId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(unitId)) {
        return res.status(400).json({ message: 'Invalid unitId.' });
      }
      filter.unitId = unitId;
    }

    if (eventId && eventId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({ message: 'Invalid eventId.' });
      }
      filter.eventId = eventId;
    } else if (eventName && eventName !== 'all' && String(eventName).trim()) {
      filter.eventName = new RegExp(
        `^${String(eventName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
        'i'
      );
    }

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

    const sheets = await Attendance.find(filter)
      .populate('unitId', 'unitName unitCode')
      .populate('records.candidateId', 'name phone designation')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    const formatted = sheets.map((sheet) => {
      const presentCount = sheet.records.filter((r) => r.status === 'Present').length;
      const absentCount = sheet.records.filter((r) => r.status === 'Absent').length;
      const totalCount = sheet.records.length;
      return {
        _id: sheet._id,
        eventId: sheet.eventId || null,
        eventName: sheet.eventName,
        date: formatDateYMD(sheet.date),
        unit: sheet.unitId,
        presentCount,
        absentCount,
        totalCount,
        attendancePercentage: totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0,
        records: sheet.records.map((r) => ({
          candidateId: r.candidateId?._id || r.candidateId,
          name: r.candidateId?.name || 'Removed Candidate',
          phone: r.candidateId?.phone || '-',
          designation: r.candidateId?.designation || '',
          status: r.status,
        })),
      };
    });

    return res.json({ reports: formatted });
  } catch (err) {
    next(err);
  }
});

// POST /api/sector/attendance - Save or update attendance for a selected event/session and unit
router.post('/attendance', async (req, res, next) => {
  try {
    const { eventId, eventName, date, unitId, records } = req.body || {};

    if (!unitId || !Array.isArray(records)) {
      return res.status(400).json({ message: 'unitId and records array are required.' });
    }
    if (!mongoose.Types.ObjectId.isValid(unitId)) {
      return res.status(400).json({ message: 'Invalid unitId.' });
    }

    const unitExists = await Unit.exists({ _id: unitId });
    if (!unitExists) {
      return res.status(404).json({ message: 'Selected unit not found.' });
    }

    let resolvedEventId = null;
    let resolvedEventName = '';
    let resolvedDate = null;

    if (eventId) {
      if (!mongoose.Types.ObjectId.isValid(eventId)) {
        return res.status(400).json({ message: 'Invalid eventId.' });
      }
      const ev = await EventSession.findById(eventId);
      if (!ev) {
        return res.status(404).json({ message: 'Selected event/session does not exist.' });
      }
      if (!ev.isActive) {
        return res.status(400).json({
          message: 'This event/session is closed. Reopen it in Events to mark attendance.',
        });
      }
      resolvedEventId = ev._id;
      resolvedEventName = ev.title;
      resolvedDate = ev.date;
    } else {
      if (!eventName || !date) {
        return res.status(400).json({
          message: 'Please select an active session/event before saving attendance.',
        });
      }
      resolvedDate = normalizeUtcDate(date);
      if (!resolvedDate) {
        return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
      }
      resolvedEventName = String(eventName).trim();
    }

    const unitCandidates = await Candidate.find({ unitId }).select('_id').lean();
    const validCandidateIds = new Set(unitCandidates.map((c) => String(c._id)));

    const sanitizedRecords = [];
    for (const rec of records) {
      if (!rec || !validCandidateIds.has(String(rec.candidateId))) {
        continue;
      }
      const status = rec.status === 'Absent' ? 'Absent' : 'Present';
      sanitizedRecords.push({
        candidateId: rec.candidateId,
        status,
      });
    }

    const saved = await Attendance.findOneAndUpdate(
      { unitId, eventName: resolvedEventName, date: resolvedDate },
      {
        $set: {
          eventId: resolvedEventId,
          eventName: resolvedEventName,
          date: resolvedDate,
          unitId,
          records: sanitizedRecords,
        },
      },
      { new: true, upsert: true, runValidators: true }
    )
      .populate('unitId', 'unitName unitCode')
      .lean();

    return res.status(201).json({
      message: 'Attendance saved successfully.',
      attendance: {
        ...saved,
        date: formatDateYMD(saved.date),
      },
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sector/attendance/:id
router.delete('/attendance/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid attendance ID.' });
    }
    const deleted = await Attendance.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Attendance record not found.' });
    }
    return res.json({ message: 'Attendance record deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
