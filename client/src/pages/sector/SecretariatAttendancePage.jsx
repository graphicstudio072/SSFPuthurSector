import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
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

function buildWhatsAppAttendanceMessage({ attendanceType, date, rows }) {
  const total = rows.length;
  const presentList = rows.filter((r) => r.status === 'Present');
  const absentList = rows.filter((r) => r.status === 'Absent');
  const excusedList = rows.filter((r) => r.status === 'Excused');

  const formatRow = (r) => {
    if (attendanceType === 'Executive') {
      const origin =
        r.participantType === 'candidate'
          ? r.unitName || 'Unit'
          : `Secretariat — ${r.designation}`;
      return `• ${r.fullName} (${origin})`;
    }
    return `• ${r.fullName} (${r.designation})`;
  };

  const lines = [
    `*SSF Puthoor Sector – ${attendanceType} Attendance*`,
    `📅 *Date:* ${date}`,
    '',
    `📊 *Summary Counts:*`,
    `Total: ${total} | Present: ${presentList.length} | Absent: ${absentList.length} | Excused: ${excusedList.length}`,
  ];

  if (presentList.length > 0) {
    lines.push('', `✅ *Present (${presentList.length}):*`, ...presentList.map(formatRow));
  }
  if (absentList.length > 0) {
    lines.push('', `❌ *Absent (${absentList.length}):*`, ...absentList.map(formatRow));
  }
  if (excusedList.length > 0) {
    lines.push('', `🕒 *Excused (${excusedList.length}):*`, ...excusedList.map(formatRow));
  }

  return lines.join('\n');
}

export default function SecretariatAttendancePage() {
  const [selectedDate, setSelectedDate] = useState(getTodayYMD);
  const [attendanceType, setAttendanceType] = useState('Secretariat');
  const [unitFilter, setUnitFilter] = useState('all');
  const [units, setUnits] = useState([]);
  const [rows, setRows] = useState([]);
  const [history, setHistory] = useState([]);
  const [isMarked, setIsMarked] = useState(false);
  const [existingSheetId, setExistingSheetId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sharingId, setSharingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Confirmation modal state for deleting saved attendance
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
      setUnits(data.units || []);
      setHistory(data.history || []);
      setIsMarked(Boolean(data.isMarked));
      setExistingSheetId(data.existingSheetId || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance sheet.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setUnitFilter('all');
    loadAttendance(selectedDate, attendanceType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, attendanceType]);

  function setParticipantStatus(rowKey, status) {
    setRows((prev) =>
      prev.map((row) => (row.rowKey === rowKey ? { ...row, status } : row))
    );
  }

  function markAll(status) {
    const visibleKeys = new Set(filteredRows.map((r) => r.rowKey));
    setRows((prev) =>
      prev.map((row) => (visibleKeys.has(row.rowKey) ? { ...row, status } : row))
    );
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
        records: rows.map((r) => ({
          participantType: r.participantType || 'secretariat_member',
          memberId: r.memberId || null,
          candidateId: r.candidateId || null,
          status: r.status,
        })),
      };
      const { data } = await api.post('/sector/secretariat-attendance', payload);
      setNotice(data.message || `${attendanceType} attendance saved.`);
      await loadAttendance(selectedDate, attendanceType);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  }

  function handleShareCurrentWhatsApp() {
    if (rows.length === 0) return;
    const msg = buildWhatsAppAttendanceMessage({
      attendanceType,
      date: selectedDate,
      rows,
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }

  async function handleShareHistoryWhatsApp(item) {
    try {
      setSharingId(item._id);
      const type = item.attendanceType || 'Secretariat';
      const { data } = await api.get('/sector/secretariat-attendance', {
        params: { date: item.date, attendanceType: type },
      });
      const msg = buildWhatsAppAttendanceMessage({
        attendanceType: type,
        date: item.date,
        rows: data.rows || [],
      });
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to prepare WhatsApp summary.');
    } finally {
      setSharingId(null);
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

  const filteredRows =
    attendanceType === 'Executive'
      ? rows.filter((r) => {
          if (unitFilter === 'all') return true;
          if (unitFilter === 'secretariat') return r.participantType === 'secretariat_member';
          return r.unitId === unitFilter;
        })
      : rows;

  const presentCount = rows.filter((r) => r.status === 'Present').length;
  const absentCount = rows.filter((r) => r.status === 'Absent').length;
  const excusedCount = rows.filter((r) => r.status === 'Excused').length;

  return (
    <PortalLayout pageTitle="Secretariat & Executive Attendance">
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Secretariat &amp; Executive Attendance Tracking
          </h2>
          <p className="text-sm text-slate-500">
            Mark Present, Absent, or Excused for Secretariat Members or full Executive committee (Secretariat + Unit Candidates), and share summaries directly to WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Secretariat / Executive Toggle Tabs */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {['Secretariat', 'Executive'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setAttendanceType(t)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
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
            onClick={handleShareCurrentWhatsApp}
            disabled={rows.length === 0 || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Share to WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || rows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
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
                  {attendanceType === 'Executive'
                    ? 'Includes Secretariat Members & all Unit Candidates'
                    : 'Includes Secretariat Members only'}{' '}
                  &bull; {isMarked ? 'Saved (editable)' : 'Not yet saved'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {attendanceType === 'Executive' && (
                <select
                  value={unitFilter}
                  onChange={(e) => setUnitFilter(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white font-medium mr-1"
                >
                  <option value="all">All ({rows.length})</option>
                  <option value="secretariat">Secretariat Members Only</option>
                  {units.map((u) => (
                    <option key={u._id} value={u._id}>
                      Unit: {u.unitName}
                    </option>
                  ))}
                </select>
              )}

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
                  Delete
                </button>
              )}

              {filteredRows.length > 0 && (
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
          ) : filteredRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No participants found for this filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <div
                  key={row.rowKey}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm text-slate-900">{row.fullName}</p>
                      {attendanceType === 'Executive' && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            row.participantType === 'candidate'
                              ? 'bg-teal-50 text-teal-800 border-teal-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {row.participantType === 'candidate' && <Building2 className="h-3 w-3" />}
                          {row.unitName}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {row.designation} &bull; {row.phone}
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
                      const isActive = row.status === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setParticipantStatus(row.rowKey, opt.label)}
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

        {/* Saved Attendance Records with WhatsApp Share & Delete Action */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 h-fit">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Saved Attendance Records</h3>
          <p className="text-xs text-slate-500 mb-4">
            Click to view/edit, share to WhatsApp, or delete
          </p>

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

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleShareHistoryWhatsApp(item)}
                      disabled={sharingId === item._id}
                      className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                      title="Share saved attendance to WhatsApp"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                      title="Delete saved attendance"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Deleting Saved Attendance */}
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
