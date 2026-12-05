import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck2,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import PosterBanner from '../../components/PosterBanner';

export default function SectorDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // General Secretary Secretariat Meeting Reports (Feature 11)
  const [gsSummary, setGsSummary] = useState({
    secretariatEventsCount: 0,
    executiveEventsCount: 0,
    secretariatEvents: [],
    memberAttendance: [],
  });
  const [meetingReports, setMeetingReports] = useState([]);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [editingReportId, setEditingReportId] = useState(null);
  const [reportForm, setReportForm] = useState({
    eventId: '',
    meetingTitle: '',
    meetingDate: new Date().toISOString().slice(0, 10),
    secretariatEventsCount: 0,
    executiveEventsCount: 0,
    reportContent: '',
    decisions: '',
  });
  const [savingReport, setSavingReport] = useState(false);
  const [reportNotice, setReportNotice] = useState('');

  async function loadMeetingReportsData() {
    try {
      const [sumRes, repRes] = await Promise.all([
        api.get('/sector/gs-summary'),
        api.get('/sector/secretariat-meeting-reports'),
      ]);
      setGsSummary(sumRes.data || {});
      setMeetingReports(repRes.data?.reports || []);
    } catch {
      // non-blocking
    }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api.get('/sector/dashboard');
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load sector analytics.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    loadMeetingReportsData();
    return () => { active = false; };
  }, []);

  function openNewMeetingReport() {
    setEditingReportId(null);
    const firstEv = gsSummary.secretariatEvents?.[0];
    setReportForm({
      eventId: firstEv?._id || '',
      meetingTitle: firstEv?.title || '',
      meetingDate: firstEv?.date || new Date().toISOString().slice(0, 10),
      secretariatEventsCount: gsSummary.secretariatEventsCount || 0,
      executiveEventsCount: gsSummary.executiveEventsCount || 0,
      reportContent: '',
      decisions: '',
    });
    setReportModalOpen(true);
  }

  function openEditMeetingReport(rep) {
    setEditingReportId(rep._id);
    setReportForm({
      eventId: rep.eventId || '',
      meetingTitle: rep.meetingTitle,
      meetingDate: rep.meetingDate,
      secretariatEventsCount: rep.secretariatEventsCount ?? 0,
      executiveEventsCount: rep.executiveEventsCount ?? 0,
      reportContent: rep.reportContent || '',
      decisions: rep.decisions || '',
    });
    setReportModalOpen(true);
  }

  function handleSelectSecretariatEvent(evId) {
    const found = (gsSummary.secretariatEvents || []).find((e) => e._id === evId);
    setReportForm((prev) => ({
      ...prev,
      eventId: evId,
      meetingTitle: found ? found.title : prev.meetingTitle,
      meetingDate: found ? found.date : prev.meetingDate,
    }));
  }

  function handlePullLiveCounts() {
    setReportForm((prev) => ({
      ...prev,
      secretariatEventsCount: gsSummary.secretariatEventsCount || 0,
      executiveEventsCount: gsSummary.executiveEventsCount || 0,
    }));
  }

  async function handleSaveMeetingReport(e) {
    e.preventDefault();
    try {
      setSavingReport(true);
      const payload = {
        ...reportForm,
        attendanceSnapshot: gsSummary.memberAttendance || [],
      };
      if (editingReportId) {
        await api.put(`/sector/secretariat-meeting-reports/${editingReportId}`, payload);
        setReportNotice(`Updated report "${reportForm.meetingTitle}".`);
      } else {
        await api.post('/sector/secretariat-meeting-reports', payload);
        setReportNotice(`Saved report "${reportForm.meetingTitle}".`);
      }
      setReportModalOpen(false);
      await loadMeetingReportsData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save meeting report.');
    } finally {
      setSavingReport(false);
    }
  }

  async function handleDeleteMeetingReport(rep) {
    if (!window.confirm(`Delete meeting report "${rep.meetingTitle}"?`)) return;
    try {
      await api.delete(`/sector/secretariat-meeting-reports/${rep._id}`);
      setReportNotice('Secretariat meeting report deleted.');
      await loadMeetingReportsData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete meeting report.');
    }
  }

  const stats = data?.stats || {
    totalUnits: 0, totalCandidates: 0, totalAttendanceSessions: 0,
    activeEventsCount: 0, overallAttendancePercentage: 0,
    totalPresentMarks: 0, totalMarks: 0,
  };

  return (
    <PortalLayout pageTitle="Sector Master Dashboard">
      <PosterBanner />

      {error && (
        <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">{error}</div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Units', value: stats.totalUnits, icon: Building2, color: 'teal', link: '/sector/units', linkLabel: 'Manage units' },
          { label: 'Registered Candidates', value: stats.totalCandidates, icon: Users, color: 'emerald', link: '/sector/candidates', linkLabel: 'Register candidates' },
          { label: 'Overall Attendance', value: `${stats.overallAttendancePercentage}%`, icon: TrendingUp, color: 'teal', sub: `${stats.totalPresentMarks} of ${stats.totalMarks} marks` },
          { label: 'Active Sessions', value: stats.activeEventsCount, icon: CalendarCheck2, color: 'emerald', link: '/sector/events', linkLabel: 'Manage sessions' },
        ].map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{card.label}</span>
                <div className={`h-9 w-9 rounded-xl bg-${card.color}-50 text-${card.color}-700 flex items-center justify-center`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className={`mt-3 text-3xl font-bold ${idx === 2 ? 'text-emerald-700' : 'text-slate-900'}`}>
                {loading ? '—' : card.value}
              </p>
              {card.sub && <p className="mt-1 text-xs text-slate-500">{card.sub}</p>}
              {card.link && (
                <Link to={card.link} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800">
                  <span>{card.linkLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {/* Unit breakdown + Recent Sessions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Unit-wise Performance Breakdown</h2>
              <p className="text-xs text-slate-500 mt-0.5">Candidate strength and cumulative attendance rate</p>
            </div>
            <Link to="/sector/reports" className="text-xs font-semibold text-teal-700 hover:text-teal-800">View Full Reports →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4 text-center">Candidates</th>
                  <th className="py-3 px-4 text-center">Sessions</th>
                  <th className="py-3 px-4 text-center">Present / Absent</th>
                  <th className="py-3 px-4">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr><td colSpan={5} className="py-10 text-center text-slate-500">Loading...</td></tr>
                ) : (data?.unitBreakdown || []).length === 0 ? (
                  <tr><td colSpan={5} className="py-10 text-center text-slate-500">No units configured yet.</td></tr>
                ) : (
                  data.unitBreakdown.map((u) => (
                    <tr key={u.unitId} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{u.unitName}</p>
                        <p className="text-xs font-mono text-slate-500">{u.unitCode}</p>
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-slate-800">{u.candidateCount}</td>
                      <td className="py-3.5 px-4 text-center text-slate-600">{u.sessionsCount}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="text-emerald-700 font-semibold">{u.presentCount}</span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-rose-600 font-semibold">{u.absentCount}</span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[160px]">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-teal-600 rounded-full" style={{ width: `${u.attendancePercentage}%` }} />
                          </div>
                          <span className="text-xs font-bold text-slate-700 w-10 text-right">{u.attendancePercentage}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-200 flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Sessions</h2>
              <p className="text-xs text-slate-500">Latest marked attendance records</p>
            </div>
          </div>
          <div className="p-4 space-y-3 flex-1">
            {loading ? (
              <p className="text-sm text-slate-500 py-6 text-center">Loading...</p>
            ) : (data?.recentEvents || []).length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No attendance recorded yet.</p>
            ) : (
              data.recentEvents.map((ev) => (
                <div key={ev._id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{ev.eventName}</p>
                      <p className="text-xs text-teal-700 font-medium mt-0.5">{ev.unitName}</p>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">{ev.date}</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3 text-xs">
                    <span className="text-emerald-700 font-semibold">Present: {ev.presentCount}</span>
                    <span className="text-rose-600 font-semibold">Absent: {ev.absentCount}</span>
                    <span className="text-slate-500 ml-auto">Total: {ev.totalCount}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Secretariat Meeting Reports (General Secretary View) */}
      <div className="mt-6 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Secretariat Meeting Reports (General Secretary)
              </h2>
              <p className="text-xs text-slate-500">
                Write, save, and manage reports for Secretariat meetings &bull; Secretariat Events:{' '}
                <strong>{gsSummary.secretariatEventsCount}</strong> | Executive Events:{' '}
                <strong>{gsSummary.executiveEventsCount}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewMeetingReport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Write Meeting Report</span>
          </button>
        </div>

        {reportNotice && (
          <div className="mx-5 mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
            <span>{reportNotice}</span>
            <button type="button" onClick={() => setReportNotice('')}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="p-5">
          {meetingReports.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No Secretariat meeting reports saved yet. Click &ldquo;Write Meeting Report&rdquo; to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {meetingReports.map((rep) => (
                <div
                  key={rep._id}
                  className="rounded-xl border border-slate-200 p-4 bg-slate-50/40 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{rep.meetingTitle}</h3>
                        <p className="text-xs text-teal-700 font-medium mt-0.5">{rep.meetingDate}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMeetingReport(rep)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                          title="Edit report"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMeetingReport(rep)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          title="Delete report"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                      <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                        Secretariat Events: {rep.secretariatEventsCount}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Executive Events: {rep.executiveEventsCount}
                      </span>
                    </div>

                    {rep.reportContent && (
                      <p className="mt-2.5 text-xs text-slate-700 whitespace-pre-line line-clamp-3">
                        {rep.reportContent}
                      </p>
                    )}
                    {rep.decisions && (
                      <p className="mt-2 text-xs text-slate-600 bg-white rounded-lg p-2 border border-slate-200">
                        <strong>Decisions:</strong> {rep.decisions}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Write / Edit Secretariat Meeting Report */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingReportId ? 'Edit Secretariat Meeting Report' : 'Write Secretariat Meeting Report'}
              </h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMeetingReport} className="space-y-4">
              {gsSummary.secretariatEvents?.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Select Secretariat Meeting (optional)
                  </label>
                  <select
                    value={reportForm.eventId}
                    onChange={(e) => handleSelectSecretariatEvent(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">-- Custom Meeting --</option>
                    {gsSummary.secretariatEvents.map((ev) => (
                      <option key={ev._id} value={ev._id}>
                        {ev.title} ({ev.date})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Meeting Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={reportForm.meetingTitle}
                    onChange={(e) => setReportForm({ ...reportForm, meetingTitle: e.target.value })}
                    placeholder="e.g. Monthly Secretariat Meet"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Meeting Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={reportForm.meetingDate}
                    onChange={(e) => setReportForm({ ...reportForm, meetingDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Events Count Summary
                  </span>
                  <button
                    type="button"
                    onClick={handlePullLiveCounts}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Pull Live Counts from Admin Portal
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Secretariat Events Count
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={reportForm.secretariatEventsCount}
                      onChange={(e) =>
                        setReportForm({
                          ...reportForm,
                          secretariatEventsCount: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Executive Events Count
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={reportForm.executiveEventsCount}
                      onChange={(e) =>
                        setReportForm({
                          ...reportForm,
                          executiveEventsCount: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Report Details / Minutes
                </label>
                <textarea
                  rows={4}
                  value={reportForm.reportContent}
                  onChange={(e) => setReportForm({ ...reportForm, reportContent: e.target.value })}
                  placeholder="Write detailed Secretariat meeting report..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Key Decisions &amp; Action Items
                </label>
                <textarea
                  rows={2}
                  value={reportForm.decisions}
                  onChange={(e) => setReportForm({ ...reportForm, decisions: e.target.value })}
                  placeholder="Summary of resolutions or action items..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingReport ? 'Saving...' : 'Save Meeting Report'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
