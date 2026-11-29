import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Save,
  X,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';

const PRESET_EVENTS = [
  'Sector Executive Meet',
  'Monthly Halqa Majlis',
  'Sahityolsav Prep Meet',
  'Unit Conference',
];

function getTodayYMD() {
  return new Date().toISOString().slice(0, 10);
}

export default function AttendanceMarkingPage() {
  const [units, setUnits] = useState([]);
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [eventName, setEventName] = useState('Sector Executive Meet');
  const [date, setDate] = useState(getTodayYMD);

  const [rows, setRows] = useState([]);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadUnits() {
      try {
        setLoadingUnits(true);
        const { data } = await api.get('/sector/units');
        const list = data.units || [];
        if (active) {
          setUnits(list);
          if (list.length > 0) {
            setSelectedUnitId(list[0]._id);
          }
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load units.');
      } finally {
        if (active) setLoadingUnits(false);
      }
    }
    loadUnits();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedUnitId) return;
    let active = true;

    async function loadSheet() {
      try {
        setLoadingSheet(true);
        setError('');
        const { data } = await api.get('/sector/attendance/sheet', {
          params: {
            unitId: selectedUnitId,
            eventName: eventName.trim(),
            date,
          },
        });
        if (active) {
          setRows(data.rows || []);
          setAlreadyMarked(Boolean(data.alreadyMarked));
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load candidate sheet.');
      } finally {
        if (active) setLoadingSheet(false);
      }
    }

    loadSheet();
    return () => {
      active = false;
    };
  }, [selectedUnitId, eventName, date]);

  function toggleStatus(candidateId, newStatus) {
    setRows((prev) =>
      prev.map((row) =>
        row.candidateId === candidateId ? { ...row, status: newStatus } : row
      )
    );
  }

  function markAll(status) {
    setRows((prev) => prev.map((row) => ({ ...row, status })));
  }

  async function handleSave() {
    setError('');
    setNotice('');

    if (!selectedUnitId || !eventName.trim() || !date) {
      setError('Please select a Unit, Event Name, and Date before saving.');
      return;
    }

    if (rows.length === 0) {
      setError('This unit has no registered candidates to mark attendance for.');
      return;
    }

    try {
      setSaving(true);
      await api.post('/sector/attendance', {
        unitId: selectedUnitId,
        eventName: eventName.trim(),
        date,
        records: rows.map((r) => ({
          candidateId: r.candidateId,
          status: r.status,
        })),
      });
      setAlreadyMarked(true);
      const unitObj = units.find((u) => u._id === selectedUnitId);
      setNotice(
        `Attendance saved for ${unitObj?.unitName || 'unit'} — "${eventName.trim()}" (${date}).`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  }

  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const absentCount = rows.filter((r) => r.status === 'Absent').length;

  return (
    <PortalLayout pageTitle="Interactive Attendance Marking">
      {notice && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Event / Date / Unit Selector Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs mb-6">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Session Details</h2>
            <p className="text-xs text-slate-500">
              Select a unit, event name, and date to load candidates and mark attendance
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Filter by Unit *
            </label>
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              disabled={loadingUnits}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {units.length === 0 && <option value="">No units available</option>}
              {units.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.unitName} ({u.unitCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Event Name *
            </label>
            <input
              type="text"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="e.g. Sector Executive Meet"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Event Date *
            </label>
            <div className="relative">
              <Calendar className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        {/* Quick Event Presets */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Quick select:</span>
          {PRESET_EVENTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setEventName(preset)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                eventName === preset
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-teal-50 hover:text-teal-800'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Attendance Marking Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-base font-bold text-slate-900">
              Candidates ({rows.length})
            </h3>
            {alreadyMarked && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Existing Record Loaded
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Present: {presentCount}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
              Absent: {absentCount}
            </span>
          </div>

          {/* Bulk Actions & Save Button */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => markAll('Present')}
              disabled={rows.length === 0 || loadingSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="h-4 w-4" />
              <span>Mark All Present</span>
            </button>

            <button
              type="button"
              onClick={() => markAll('Absent')}
              disabled={rows.length === 0 || loadingSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              <span>Mark All Absent</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || rows.length === 0 || loadingSheet}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Candidate Name</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4 text-right">Attendance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loadingSheet ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Loading unit candidates...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No candidates registered in this unit yet. Add candidates first.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={row.candidateId} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 text-slate-400 font-medium">{idx + 1}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{row.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{row.designation || 'Member'}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{row.phone}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => toggleStatus(row.candidateId, 'Present')}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            row.status === 'Present'
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-emerald-700'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Present</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(row.candidateId, 'Absent')}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            row.status === 'Absent'
                              ? 'bg-rose-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-rose-700'
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Absent</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PortalLayout>
  );
}
