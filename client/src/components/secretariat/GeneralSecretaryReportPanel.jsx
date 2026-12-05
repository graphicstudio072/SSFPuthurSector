import { useEffect, useState } from 'react';
import { FileText, RefreshCw, Save, Trash2 } from 'lucide-react';
import api from '../../api/axios';

export default function GeneralSecretaryReportPanel() {
  const [summary, setSummary] = useState({
    secretariatEventsCount: 0,
    executiveEventsCount: 0,
    secretariatEvents: [],
    memberAttendance: [],
    reports: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    eventId: '',
    meetingTitle: '',
    meetingDate: new Date().toISOString().slice(0, 10),
    secretariatEventsCount: 0,
    executiveEventsCount: 0,
    reportContent: '',
    decisions: '',
  });

  async function loadSummary() {
    try {
      setLoading(true);
      const { data } = await api.get('/secretariat/gs-summary');
      setSummary(data);
      setForm((prev) => ({
        ...prev,
        secretariatEventsCount: data.secretariatEventsCount || 0,
        executiveEventsCount: data.executiveEventsCount || 0,
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load General Secretary summary.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSummary();
  }, []);

  function pullLiveCounts() {
    setForm((prev) => ({
      ...prev,
      secretariatEventsCount: summary.secretariatEventsCount || 0,
      executiveEventsCount: summary.executiveEventsCount || 0,
    }));
    setNotice('Pulled latest Secretariat & Executive event counts from Admin portal.');
  }

  async function handleSaveReport(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      setSaving(true);
      await api.post('/secretariat/meeting-reports', {
        ...form,
        attendanceSnapshot: summary.memberAttendance || [],
      });
      setNotice('General Secretary report saved successfully.');
      setForm((prev) => ({ ...prev, meetingTitle: '', reportContent: '', decisions: '' }));
      await loadSummary();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save report.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this saved report?')) return;
    try {
      await api.delete(`/secretariat/meeting-reports/${id}`);
      await loadSummary();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete report.');
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Separate Secretariat & Executive Attendance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Separate Secretariat &amp; Executive Attendance Summary
            </h3>
            <p className="text-xs text-slate-500">
              Secretariat Events: <strong>{summary.secretariatEventsCount}</strong> &bull; Executive Events:{' '}
              <strong>{summary.executiveEventsCount}</strong>
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Designation</th>
                <th className="px-5 py-3 text-center">Secretariat Attendance</th>
                <th className="px-5 py-3 text-center">Executive Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500">Loading...</td></tr>
              ) : summary.memberAttendance.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500">No members found.</td></tr>
              ) : (
                summary.memberAttendance.map((m) => (
                  <tr key={m.memberId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-900">{m.fullName}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">{m.designation}</td>
                    <td className="px-5 py-3 text-center font-semibold text-teal-700">
                      {m.secretariatPresent} / {m.secretariatTotal}
                    </td>
                    <td className="px-5 py-3 text-center font-semibold text-emerald-700">
                      {m.executivePresent} / {m.executiveTotal}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* General Secretary Report Writing Form */}
      <form
        onSubmit={handleSaveReport}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-700" />
            <span>Write General Secretary Report</span>
          </h3>
          <button
            type="button"
            onClick={pullLiveCounts}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Pull Admin Event Counts
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Meeting / Report Title *</label>
            <input
              type="text"
              required
              value={form.meetingTitle}
              onChange={(e) => setForm({ ...form, meetingTitle: e.target.value })}
              placeholder="e.g. Monthly Secretariat Report"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Date *</label>
            <input
              type="date"
              required
              value={form.meetingDate}
              onChange={(e) => setForm({ ...form, meetingDate: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sec. Events</label>
              <input
                type="number"
                min="0"
                value={form.secretariatEventsCount}
                onChange={(e) => setForm({ ...form, secretariatEventsCount: Number(e.target.value) || 0 })}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Exec. Events</label>
              <input
                type="number"
                min="0"
                value={form.executiveEventsCount}
                onChange={(e) => setForm({ ...form, executiveEventsCount: Number(e.target.value) || 0 })}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        <textarea
          rows={4}
          value={form.reportContent}
          onChange={(e) => setForm({ ...form, reportContent: e.target.value })}
          placeholder="Write report details..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />

        <textarea
          rows={2}
          value={form.decisions}
          onChange={(e) => setForm({ ...form, decisions: e.target.value })}
          placeholder="Key decisions & action items..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save General Secretary Report'}</span>
        </button>
      </form>

      {/* Saved Reports */}
      {summary.reports.length > 0 && (
        <div className="space-y-3">
          {summary.reports.map((rep) => (
            <div key={rep._id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{rep.meetingTitle}</h4>
                  <p className="text-xs text-slate-500">
                    {rep.meetingDate} &bull; Secretariat Events: {rep.secretariatEventsCount} &bull; Executive Events: {rep.executiveEventsCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(rep._id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {rep.reportContent && <p className="mt-2 text-xs text-slate-700 whitespace-pre-line">{rep.reportContent}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
