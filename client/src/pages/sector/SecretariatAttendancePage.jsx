import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Save,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';

function getTodayYMD() {
  return new Date().toISOString().slice(0, 10);
}

export default function SecretariatAttendancePage() {
  const [selectedDate, setSelectedDate] = useState(getTodayYMD);
  const [rows, setRows] = useState([]);
  const [history, setHistory] = useState([]);
  const [isMarked, setIsMarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function loadAttendance(dateStr = selectedDate) {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/sector/secretariat-attendance', {
        params: { date: dateStr },
      });
      setRows(data.rows || []);
      setHistory(data.history || []);
      setIsMarked(Boolean(data.isMarked));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load secretariat attendance.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendance(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  function setMemberStatus(memberId, status) {
    setRows((prev) =>
      prev.map((row) => (row._id === memberId ? { ...row, status } : row))
    );
  }

  function markAll(status) {
    setRows((prev) => prev.map((row) => ({ ...row, status })));
  }

  async function handleSave() {
    if (rows.length === 0) return;
    try {
      setSaving(true);
      setError('');
      setNotice('');
      const payload = {
        date: selectedDate,
        records: rows.map((r) => ({ memberId: r._id, status: r.status })),
      };
      const { data } = await api.post('/sector/secretariat-attendance', payload);
      setNotice(data.message || 'Secretariat attendance saved.');
      await loadAttendance(selectedDate);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save secretariat attendance.');
    } finally {
      setSaving(false);
    }
  }

  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const absentCount = rows.filter((r) => r.status === 'Absent').length;
  const excusedCount = rows.filter((r) => r.status === 'Excused').length;

  return (
    <PortalLayout pageTitle="Secretariat Attendance">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Secretariat Attendance Tracking</h2>
          <p className="text-sm text-slate-500">
            Select a date and mark Present, Absent, or Excused for all Secretariat Members. Syncs automatically to each member&rsquo;s dashboard.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative">
            <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-emerald-700 hover:text-emerald-900">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Attendance Sheet */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-teal-700" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Attendance Sheet — {selectedDate}
                </h3>
                <p className="text-xs text-slate-500">
                  {isMarked ? 'Previously recorded (editable)' : 'Not yet saved for this date'}
                </p>
              </div>
            </div>

            {rows.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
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
            )}
          </div>

          {/* Live Summary Bar */}
          {rows.length > 0 && (
            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center gap-4 text-xs font-semibold">
              <span className="text-slate-600">Total: {rows.length}</span>
              <span className="text-emerald-700">Present: {presentCount}</span>
              <span className="text-rose-700">Absent: {absentCount}</span>
              <span className="text-amber-700">Excused: {excusedCount}</span>
            </div>
          )}

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading attendance sheet...</div>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No Secretariat Members found. Add members in &ldquo;Secretariat Members&rdquo; first.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {rows.map((member) => (
                <div
                  key={member._id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{member.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {member.designation} &bull; {member.phone}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {[
                      {
                        label: 'Present',
                        icon: CheckCircle2,
                        activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
                        idleClass: 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700',
                      },
                      {
                        label: 'Absent',
                        icon: XCircle,
                        activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
                        idleClass: 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700',
                      },
                      {
                        label: 'Excused',
                        icon: Clock,
                        activeClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
                        idleClass: 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-700',
                      },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const isActive = member.status === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setMemberStatus(member._id, opt.label)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                            isActive ? opt.activeClass : opt.idleClass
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

        {/* Recent Recorded Dates */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 h-fit">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Recent Attendance Dates</h3>
          <p className="text-xs text-slate-500 mb-4">Click a date to view or update its records</p>

          {history.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center border border-dashed border-slate-200 rounded-xl">
              No attendance recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {history.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setSelectedDate(item.date)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    selectedDate === item.date
                      ? 'border-teal-500 bg-teal-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-800">{item.date}</span>
                    <span className="text-[11px] font-medium text-slate-500">{item.total} members</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="text-emerald-700">{item.presentCount} Present</span>
                    <span className="text-slate-300">&bull;</span>
                    <span className="text-rose-700">{item.absentCount} Absent</span>
                    <span className="text-slate-300">&bull;</span>
                    <span className="text-amber-700">{item.excusedCount} Excused</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  );
}
