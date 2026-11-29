const express = require('express');
const mongoose = require('mongoose');
const Unit = require('../models/Unit');
const User = require('../models/User');
const Candidate = require('../models/Candidate');
const Attendance = require('../models/Attendance');
const { verifyToken, blockUnitAdminMutations, isSectorAdmin } = require('../middleware/auth');
const { normalizeUtcDate, formatDateYMD } = require('../utils/dateUtils');

const router = express.Router();

// Strictly enforce authentication + block Unit Admin mutations + require Sector Admin
router.use(verifyToken, blockUnitAdminMutations, isSectorAdmin);

// GET /api/sector/dashboard - Master analytics across all units
router.get('/dashboard', async (req, res, next) => {
  try {
    const [units, candidates, attendances] = await Promise.all([
      Unit.find().sort({ unitName: 1 }).lean(),
      Candidate.find().lean(),
      Attendance.find().populate('unitId', 'unitName unitCode').sort({ date: -1, createdAt: -1 }).lean(),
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

    if (!unitName || !unitCode) {
      return res.status(400).json({ message: 'Unit name and unit code are required.' });
    }

    const cleanCode = String(unitCode).trim().toUpperCase();
    const existingUnit = await Unit.findOne({ unitCode: cleanCode });
    if (existingUnit) {
      return res.status(409).json({ message: `Unit code "${cleanCode}" already exists.` });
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

    // Handle optional Unit Admin credentials update/creation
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
    if (!name || !phone || !unitId) {
      return res.status(400).json({ message: 'Name, phone, and unit are required.' });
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
      designation: designation ? String(designation).trim() : '',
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
    if (designation !== undefined) update.designation = String(designation).trim();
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

// GET /api/sector/attendance/sheet - Load unit candidates + existing attendance for marking
router.get('/attendance/sheet', async (req, res, next) => {
  try {
    const { unitId, eventName, date } = req.query;
    if (!unitId || !mongoose.Types.ObjectId.isValid(unitId)) {
      return res.status(400).json({ message: 'Valid unitId is required.' });
    }

    const candidates = await Candidate.find({ unitId }).sort({ name: 1 }).lean();

    let existingSheet = null;
    if (eventName && date) {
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
      existingSheetId: existingSheet ? existingSheet._id : null,
      alreadyMarked: Boolean(existingSheet),
      rows,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/sector/attendance - Consolidated attendance reports with unit/date/event filters
router.get('/attendance', async (req, res, next) => {
  try {
    const { unitId, eventName, date, startDate, endDate } = req.query;
    const filter = {};

    if (unitId && unitId !== 'all') {
      if (!mongoose.Types.ObjectId.isValid(unitId)) {
        return res.status(400).json({ message: 'Invalid unitId.' });
      }
      filter.unitId = unitId;
    }

    if (eventName && eventName !== 'all' && String(eventName).trim()) {
      filter.eventName = new RegExp(`^${String(eventName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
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

// POST /api/sector/attendance - Save or update attendance for a unit, event, and date
router.post('/attendance', async (req, res, next) => {
  try {
    const { eventName, date, unitId, records } = req.body || {};

    if (!eventName || !date || !unitId || !Array.isArray(records)) {
      return res.status(400).json({
        message: 'eventName, date, unitId, and records array are required.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(unitId)) {
      return res.status(400).json({ message: 'Invalid unitId.' });
    }

    const normalizedDate = normalizeUtcDate(date);
    if (!normalizedDate) {
      return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const unitExists = await Unit.exists({ _id: unitId });
    if (!unitExists) {
      return res.status(404).json({ message: 'Selected unit not found.' });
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

    const cleanEventName = String(eventName).trim();

    const saved = await Attendance.findOneAndUpdate(
      { unitId, eventName: cleanEventName, date: normalizedDate },
      {
        $set: {
          eventName: cleanEventName,
          date: normalizedDate,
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
