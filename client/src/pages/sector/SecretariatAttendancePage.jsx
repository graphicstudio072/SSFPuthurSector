import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Save,
  Trash2,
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
  const [attendanceType, setAttendanceType] = useState('Secretariat');
  const [rows, setRows] = useState([]);
  const [history, setHistory] = useState([]);
  const [isMarked, setIsMarked] = useState(false);
  const [existingSheetId, setExistingSheetId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Confirmation modal state for deleting saved Secretariat attendance
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function loadAttendance(dateStr = selectedDate, typeStr = attendanceType) {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/sector/secretariat-attendance', {
        params: { date: dateStr, attendanceType: typeStr },
      });
      setRows(data.rows || []);
      setHistory(data.history || []);
      setIsMarked(Boolean(data.isMarked));
      setExistingSheetId(data.existingSheetId || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load secretariat attendance.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendance(selectedDate, attendanceType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, attendanceType]);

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
        attendanceType,
        records: rows.map((r) => ({ memberId: r._id, status: r.status })),
      };
      const { data } = await api.post('/sector/secretariat-attendance', payload);
      setNotice(data.message || 'Secretariat attendance saved.');
      await loadAttendance(selectedDate, attendanceType);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save secretariat attendance.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteSheet() {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setError('');
      setNotice('');
      await api.delete(`/sector/secretariat-attendance/${deleteTarget._id}`);
      setNotice(
        `Deleted saved ${deleteTarget.attendanceType || 'Secretariat'} attendance record for ${deleteTarget.date}.`
      );
      setDeleteTarget(null);
      await loadAttendance(selectedDate, attendanceType);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete attendance record.');
    } finally {
      setDeleting(false);
    }
  }

  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const absentCount = rows.filter((r) => r.status === 'Absent').length;
  const excusedCount = rows.filter((r) => r.status === 'Excused').length;

  return (
    <PortalLayout pageTitle="Secretariat Attendance">
      <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Secretariat &amp; Executive Attendance Tracking</h2>
          <p className="text-sm text-slate-500">
            Select attendance type and date to mark Present, Absent, or Excused for Secretariat Members.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Separate Secretariat / Executive Attendance Type Toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {['Secretariat', 'Executive'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setAttendanceType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  attendanceType === t
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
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
                  {attendanceType} Attendance Sheet — {selectedDate}
                </h3>
                <p className="text-xs text-slate-500">
                  {isMarked ? 'Previously recorded (editable)' : 'Not yet saved for this date'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {isMarked && existingSheetId && (
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      _id: existingSheetId,
                      date: selectedDate,
                      attendanceType,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200 cursor-pointer mr-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Record
                </button>
              )}
              {rows.length > 0 && (
                <>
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
                </>
              )}
            </div>
          </div>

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

        {/* Recent Recorded Dates with Delete Action */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 h-fit">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Saved Attendance Records</h3>
          <p className="text-xs text-slate-500 mb-4">Click to view/edit, or delete incorrect entries</p>

          {history.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center border border-dashed border-slate-200 rounded-xl">
              No attendance recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {history.map((item) => (
                <div
                  key={item._id}
                  className={`p-3 rounded-xl border transition-colors flex items-start justify-between gap-2 ${
                    selectedDate === item.date && attendanceType === item.attendanceType
                      ? 'border-teal-500 bg-teal-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAttendanceType(item.attendanceType || 'Secretariat');
                      setSelectedDate(item.date);
                    }}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-800">{item.date}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {item.attendanceType || 'Secretariat'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className="text-emerald-700">{item.presentCount} P</span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-rose-700">{item.absentCount} A</span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-amber-700">{item.excusedCount} E</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer shrink-0"
                    title="Delete saved attendance"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Deleting Saved Secretariat Attendance */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Attendance Record?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 mb-5">
              Are you sure you want to permanently delete the{' '}
              <strong>{deleteTarget.attendanceType || 'Secretariat'}</strong> attendance record for{' '}
              <strong>{deleteTarget.date}</strong>?
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteSheet}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
