import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Save, UserCheck, X, XCircle } from 'lucide-react';
import api from '../../api/axios';

export default function AttendanceTrackerPanel() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendanceType, setAttendanceType] = useState('Secretariat');
  const [rows, setRows] = useState([]);
  const [isMarked, setIsMarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function loadSheet(d = date, t = attendanceType) {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/secretariat/attendance-tracker', {
        params: { date: d, attendanceType: t },
      });
      setRows(data.rows || []);
      setIsMarked(Boolean(data.isMarked));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance tracker.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSheet(date, attendanceType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, attendanceType]);

  function setStatus(memberId, status) {
    setRows((prev) =>
      prev.map((r) => (r.memberId === memberId ? { ...r, status } : r))
    );
  }

  function markAll(status) {
    setRows((prev) => prev.map((r) => ({ ...r, status })));
  }

  async function handleSave() {
    if (rows.length === 0) return;
    try {
      setSaving(true);
      setError('');
      setNotice('');
      const { data } = await api.post('/secretariat/attendance-tracker', {
        date,
        attendanceType,
        records: rows.map((r) => ({ memberId: r.memberId, status: r.status })),
      });
      setNotice(data.message);
      setIsMarked(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  }

  const totalMembers = rows.length;
  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const absentCount = rows.filter((r) => r.status === 'Absent').length;
  const excusedCount = rows.filter((r) => r.status === 'Excused').length;

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-teal-700" />
            <span>Secretariat &amp; Executive Attendance Tracker</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            General Secretary exclusive tracker for Secretariat and Executive committee attendance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {['Secretariat', 'Executive'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setAttendanceType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  attendanceType === t
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative">
            <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
            />
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || rows.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Automatic Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Total Members</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{totalMembers}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold uppercase text-emerald-600">Total Present</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{presentCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold uppercase text-rose-600">Total Absent</p>
          <p className="text-2xl font-bold text-rose-700 mt-1">{absentCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-semibold uppercase text-amber-600">Total Excused</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{excusedCount}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-600">
            {attendanceType} Attendance — {date}{' '}
            {isMarked ? '(Saved — Editable)' : '(Not yet saved)'}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => markAll('Present')}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200 cursor-pointer"
            >
              All Present
            </button>
            <button
              type="button"
              onClick={() => markAll('Absent')}
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200 cursor-pointer"
            >
              All Absent
            </button>
            <button
              type="button"
              onClick={() => markAll('Excused')}
              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold border border-amber-200 cursor-pointer"
            >
              All Excused
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading members...</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No Secretariat members found.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((m) => (
              <div
                key={m.memberId}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
              >
                <div>
                  <p className="font-semibold text-sm text-slate-900">{m.fullName}</p>
                  <p className="text-xs text-slate-500">{m.designation}</p>
                </div>
                <div className="flex items-center gap-2">
                  {[
                    {
                      label: 'Present',
                      icon: CheckCircle2,
                      active: 'bg-emerald-600 text-white border-emerald-600',
                      idle: 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50',
                    },
                    {
                      label: 'Absent',
                      icon: XCircle,
                      active: 'bg-rose-600 text-white border-rose-600',
                      idle: 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50',
                    },
                    {
                      label: 'Excused',
                      icon: Clock,
                      active: 'bg-amber-500 text-white border-amber-500',
                      idle: 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50',
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setStatus(m.memberId, opt.label)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          m.status === opt.label ? opt.active : opt.idle
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
