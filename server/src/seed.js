require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Unit = require('./models/Unit');
const User = require('./models/User');
const Candidate = require('./models/Candidate');
const EventSession = require('./models/EventSession');
const Attendance = require('./models/Attendance');
const PortalSettings = require('./models/PortalSettings');
const SecretariatMember = require('./models/SecretariatMember');
const SecretariatAttendance = require('./models/SecretariatAttendance');
const { normalizeUtcDate } = require('./utils/dateUtils');

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    SecretariatAttendance.deleteMany({}),
    SecretariatMember.deleteMany({}),
    Attendance.deleteMany({}),
    EventSession.deleteMany({}),
    Candidate.deleteMany({}),
    User.deleteMany({}),
    Unit.deleteMany({}),
    PortalSettings.deleteMany({}),
  ]);

  // 1. Create default PortalSettings singleton
  await PortalSettings.create({
    key: 'default',
    logoUrl: '',
    posters: [],
    theme: {
      presetName: 'Default',
      primaryColor: '#0f766e',
      secondaryColor: '#10b981',
      sidebarColor: '#064e3b',
      sidebarTextColor: '#ffffff',
      headerColor: '#ffffff',
      cardColor: '#ffffff',
      buttonColor: '#0f766e',
      buttonTextColor: '#ffffff',
      textAccent: '#0f766e',
      borderColor: '#e2e8f0',
      borderRadius: '10px',
    },
  });

  // 2. Create Sample Units under SSF Puthoor Sector
  const units = await Unit.insertMany([
    { unitName: 'Unit A - Puthoor Town', unitCode: 'PUTH-A' },
    { unitName: 'Unit B - Kottakkunnu', unitCode: 'PUTH-B' },
    { unitName: 'Unit C - Edakkara', unitCode: 'PUTH-C' },
  ]);

  const [unitA, unitB, unitC] = units;

  // 3. Create Sector Admin and Unit Admin Users
  await User.create([
    {
      username: 'sectoradmin',
      password: 'Sector@123',
      role: 'sector_admin',
      unitId: null,
    },
    {
      username: 'unita_admin',
      password: 'UnitA@123',
      role: 'unit_admin',
      unitId: unitA._id,
    },
    {
      username: 'unitb_admin',
      password: 'UnitB@123',
      role: 'unit_admin',
      unitId: unitB._id,
    },
    {
      username: 'unitc_admin',
      password: 'UnitC@123',
      role: 'unit_admin',
      unitId: unitC._id,
    },
  ]);

  // 4. Create Sample Candidates per Unit using standardized Designations
  const unitACandidates = await Candidate.insertMany([
    { name: 'Muhammed Rasheed P', phone: '9847011201', designation: 'President', unitId: unitA._id },
    { name: 'Abdul Latheef K', phone: '9847011202', designation: 'General Secretary', unitId: unitA._id },
    { name: 'Shameer Ali M', phone: '9847011203', designation: 'Executive Secretary', unitId: unitA._id },
    { name: 'Faisal Rahman T', phone: '9847011204', designation: 'GD Secretary', unitId: unitA._id },
    { name: 'Niyasudheen V', phone: '9847011205', designation: 'Public Relations Secretary', unitId: unitA._id },
    { name: 'Salmanul Faris C', phone: '9847011206', designation: 'Secretariat Member', unitId: unitA._id },
  ]);

  const unitBCandidates = await Candidate.insertMany([
    { name: 'Aboobacker Siddique', phone: '9847022301', designation: 'President', unitId: unitB._id },
    { name: 'Hisham Muhammed', phone: '9847022302', designation: 'General Secretary', unitId: unitB._id },
    { name: 'Irshad K P', phone: '9847022303', designation: 'QD Secretary', unitId: unitB._id },
    { name: 'Ramees Raja', phone: '9847022304', designation: 'Wefri Secretary', unitId: unitB._id },
    { name: 'Junaid P K', phone: '9847022305', designation: 'Secretariat Member', unitId: unitB._id },
  ]);

  const unitCCandidates = await Candidate.insertMany([
    { name: 'Swalihudheen M', phone: '9847033401', designation: 'President', unitId: unitC._id },
    { name: 'Anas Muhammed', phone: '9847033402', designation: 'General Secretary', unitId: unitC._id },
    { name: 'Thoufeeq Rahman', phone: '9847033403', designation: "Let's Smile Secretary", unitId: unitC._id },
    { name: 'Basheer Ahamed', phone: '9847033404', designation: 'Smart Core Secretary', unitId: unitC._id },
    { name: 'Ashfaq Ali', phone: '9847033405', designation: 'Secretariat Member', unitId: unitC._id },
  ]);

  // 5. Create Sample Event / Sessions
  const event1Date = normalizeUtcDate('2026-11-15');
  const event2Date = normalizeUtcDate('2026-11-24');
  const event3Date = normalizeUtcDate('2026-12-05');

  const [halqaEvent, execEvent] = await EventSession.insertMany([
    {
      title: 'Monthly Halqa Majlis',
      date: event1Date,
      isActive: true,
      description: 'Monthly sector halqa gathering and review.',
    },
    {
      title: 'Sector Executive Meet',
      date: event2Date,
      isActive: true,
      description: 'Executive committee planning session.',
    },
    {
      title: 'Sahityolsav Prep Meet',
      date: event3Date,
      isActive: true,
      description: 'Preparation meeting for upcoming Sahityolsav.',
    },
  ]);

  // 6. Create Sample Attendance Sheets linked to EventSessions
  await Attendance.insertMany([
    {
      eventId: execEvent._id,
      eventName: execEvent.title,
      date: execEvent.date,
      unitId: unitA._id,
      records: [
        { candidateId: unitACandidates[0]._id, status: 'Present' },
        { candidateId: unitACandidates[1]._id, status: 'Present' },
        { candidateId: unitACandidates[2]._id, status: 'Present' },
        { candidateId: unitACandidates[3]._id, status: 'Absent' },
        { candidateId: unitACandidates[4]._id, status: 'Present' },
        { candidateId: unitACandidates[5]._id, status: 'Present' },
      ],
    },
    {
      eventId: halqaEvent._id,
      eventName: halqaEvent.title,
      date: halqaEvent.date,
      unitId: unitA._id,
      records: [
        { candidateId: unitACandidates[0]._id, status: 'Present' },
        { candidateId: unitACandidates[1]._id, status: 'Present' },
        { candidateId: unitACandidates[2]._id, status: 'Absent' },
        { candidateId: unitACandidates[3]._id, status: 'Present' },
        { candidateId: unitACandidates[4]._id, status: 'Absent' },
        { candidateId: unitACandidates[5]._id, status: 'Present' },
      ],
    },
    {
      eventId: execEvent._id,
      eventName: execEvent.title,
      date: execEvent.date,
      unitId: unitB._id,
      records: [
        { candidateId: unitBCandidates[0]._id, status: 'Present' },
        { candidateId: unitBCandidates[1]._id, status: 'Present' },
        { candidateId: unitBCandidates[2]._id, status: 'Absent' },
        { candidateId: unitBCandidates[3]._id, status: 'Present' },
        { candidateId: unitBCandidates[4]._id, status: 'Absent' },
      ],
    },
    {
      eventId: halqaEvent._id,
      eventName: halqaEvent.title,
      date: halqaEvent.date,
      unitId: unitB._id,
      records: [
        { candidateId: unitBCandidates[0]._id, status: 'Present' },
        { candidateId: unitBCandidates[1]._id, status: 'Present' },
        { candidateId: unitBCandidates[2]._id, status: 'Present' },
        { candidateId: unitBCandidates[3]._id, status: 'Present' },
        { candidateId: unitBCandidates[4]._id, status: 'Present' },
      ],
    },
    {
      eventId: execEvent._id,
      eventName: execEvent.title,
      date: execEvent.date,
      unitId: unitC._id,
      records: [
        { candidateId: unitCCandidates[0]._id, status: 'Present' },
        { candidateId: unitCCandidates[1]._id, status: 'Absent' },
        { candidateId: unitCCandidates[2]._id, status: 'Present' },
        { candidateId: unitCCandidates[3]._id, status: 'Present' },
        { candidateId: unitCCandidates[4]._id, status: 'Present' },
      ],
    },
  ]);

  // 7. Create Sample Secretariat Members & Secretariat Attendance
  const secUser1Id = new mongoose.Types.ObjectId();
  const secUser2Id = new mongoose.Types.ObjectId();
  const secUser3Id = new mongoose.Types.ObjectId();

  const [secMember1, secMember2, secMember3] = await SecretariatMember.insertMany([
    {
      fullName: 'Abdul Rahman K',
      designation: 'General Secretary',
      phone: '9847055101',
      userId: secUser1Id,
    },
    {
      fullName: 'Muhammed Suhail P',
      designation: 'Executive Secretary',
      phone: '9847055102',
      userId: secUser2Id,
    },
    {
      fullName: 'Faisal Rahman T',
      designation: 'Finance Secretary',
      phone: '9847055103',
      userId: secUser3Id,
    },
  ]);

  await User.create([
    {
      _id: secUser1Id,
      username: 'sec_member1',
      password: 'Member@123',
      role: 'secretariat_member',
      unitId: null,
      secretariatMemberId: secMember1._id,
    },
    {
      _id: secUser2Id,
      username: 'sec_member2',
      password: 'Member@123',
      role: 'secretariat_member',
      unitId: null,
      secretariatMemberId: secMember2._id,
    },
    {
      _id: secUser3Id,
      username: 'sec_finance',
      password: 'Member@123',
      role: 'secretariat_member',
      unitId: null,
      secretariatMemberId: secMember3._id,
    },
  ]);

  await SecretariatAttendance.insertMany([
    {
      date: event1Date,
      attendanceType: 'Secretariat',
      records: [
        { memberId: secMember1._id, status: 'Present' },
        { memberId: secMember2._id, status: 'Present' },
        { memberId: secMember3._id, status: 'Present' },
      ],
    },
    {
      date: event2Date,
      attendanceType: 'Executive',
      records: [
        { memberId: secMember1._id, status: 'Present' },
        { memberId: secMember2._id, status: 'Excused' },
        { memberId: secMember3._id, status: 'Present' },
      ],
    },
  ]);

  console.log('Database seeded successfully!');
  console.log('--- Demo Credentials ---');
  console.log('Sector Admin: sectoradmin / Sector@123');
  console.log('Unit A Admin: unita_admin / UnitA@123');
  console.log('Unit B Admin: unitb_admin / UnitB@123');
  console.log('Unit C Admin: unitc_admin / UnitC@123');
  console.log('General Secretary: sec_member1 / Member@123');
  console.log('Executive Secretary: sec_member2 / Member@123');
  console.log('Finance Secretary: sec_finance / Member@123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
