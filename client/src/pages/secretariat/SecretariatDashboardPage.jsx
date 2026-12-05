import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  FileText,
  Phone,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import PosterBanner from '../../components/PosterBanner';
import DailyReportsPanel from '../../components/secretariat/DailyReportsPanel';
import AllDailyReportsPanel from '../../components/secretariat/AllDailyReportsPanel';
import ExecutiveFinancePanel from '../../components/secretariat/ExecutiveFinancePanel';
import GeneralSecretaryReportPanel from '../../components/secretariat/GeneralSecretaryReportPanel';

export default function SecretariatDashboardPage() {
  const [data, setData] = useState(null);
  const [dailyReports, setDailyReports] = useState([]);
  const [dailyDateFilter, setDailyDateFilter] = useState('');
  const [pdfStartDate, setPdfStartDate] = useState('');
  const [pdfEndDate, setPdfEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard() {
    try {
      setLoading(true);
      setError('');
      const [dashRes, reportsRes] = await Promise.all([
        api.get('/secretariat/dashboard'),
        api.get('/secretariat/daily-reports', {
          params: dailyDateFilter ? { date: dailyDateFilter } : {},
        }),
      ]);
      setData(dashRes.data);
      setDailyReports(reportsRes.data?.reports || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Secretariat Member dashboard.');
    } finally {
      setLoading(false);
    }
  }

  async function loadDailyReportsOnly(dateVal = dailyDateFilter) {
    try {
      const { data: repData } = await api.get('/secretariat/daily-reports', {
        params: dateVal ? { date: dateVal } : {},
      });
      setDailyReports(repData?.reports || []);
    } catch {
      // non-blocking
    }
  }

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadDailyReportsOnly(dailyDateFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyDateFilter]);

  const member = data?.member;
  const designation = member?.designation || '';
  const isPresidentOrGS = ['President', 'General Secretary'].includes(designation);
  const isExecutiveSecretary = designation === 'Executive Secretary';
  const isGeneralSecretary = designation === 'General Secretary';

  const summary = data?.summary || {
    totalMarked: 0,
    presentCount: 0,
    absentCount: 0,
    excusedCount: 0,
    attendancePercentage: 0,
    latestStatus: null,
    latestDate: null,
  };

  const filteredHistory = (data?.history || []).filter(
    (item) => statusFilter === 'all' || item.status === statusFilter
  );

  // Filter reports for PDF Export (supports optional date range)
  const pdfReports = dailyReports.filter((rep) => {
    if (pdfStartDate && rep.date < pdfStartDate) return false;
    if (pdfEndDate && rep.date > pdfEndDate) return false;
    return true;
  });

  function handleExportPdf() {
    window.print();
  }

  function renderStatusBadge(status) {
    if (status === 'Present') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Present
        </span>
      );
    }
    if (status === 'Excused') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="h-3.5 w-3.5" />
          Excused
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="h-3.5 w-3.5" />
        Absent
      </span>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview & Attendance', icon: UserCheck },
    { id: 'daily-reports', label: 'Daily Reports', icon: FileText },
    ...(isPresidentOrGS
      ? [{ id: 'all-reports', label: 'All Secretariat Reports', icon: Users }]
      : []),
    ...(isExecutiveSecretary
      ? [{ id: 'finance', label: 'Event-Wise Finance', icon: Wallet }]
      : []),
    ...(isGeneralSecretary
      ? [{ id: 'gs-reports', label: 'GS Report & Attendance', icon: ShieldCheck }]
      : []),
  ];

  return (
    <PortalLayout pageTitle="Secretariat Member Dashboard">
      {/* ── Print / PDF Export Layout (Supports English & Malayalam/Unicode cleanly) ── */}
      <div className="print-only space-y-6 text-slate-900">
        <div className="border-b-2 border-slate-800 pb-4">
          <h1 className="text-2xl font-bold">SSF Puthoor Sector — Secretariat Member Report</h1>
          <p className="text-sm mt-1">
            Member: <strong>{member?.fullName}</strong> ({designation}) &bull; Phone:{' '}
            <strong>{member?.phone}</strong> &bull; Generated:{' '}
            <strong>{new Date().toLocaleDateString()}</strong>
          </p>
          {(pdfStartDate || pdfEndDate) && (
            <p className="text-xs text-slate-600 mt-1">
              Date Range: {pdfStartDate || 'Start'} to {pdfEndDate || 'Present'}
            </p>
          )}
        </div>

        <div className="grid grid-cols-4 gap-3 text-center border border-slate-300 rounded-lg p-3">
          <div>
            <p className="text-xs text-slate-500 uppercase">Attendance Rate</p>
            <p className="text-lg font-bold">{summary.attendancePercentage}%</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Present</p>
            <p className="text-lg font-bold">{summary.presentCount}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Absent</p>
            <p className="text-lg font-bold">{summary.absentCount}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Excused</p>
            <p className="text-lg font-bold">{summary.excusedCount}</p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold border-b border-slate-300 pb-1 mb-3">
            Uploaded Daily Reports ({pdfReports.length})
          </h2>
          {pdfReports.length === 0 ? (
            <p className="text-sm text-slate-500">No daily reports in the selected range.</p>
          ) : (
            <div className="space-y-4">
              {pdfReports.map((rep) => (
                <div key={rep._id} className="border border-slate-300 rounded-lg p-4 space-y-2 break-inside-avoid">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-base">{rep.title}</h3>
                    <span className="text-xs font-mono">{rep.date}</span>
                  </div>
                  {rep.summary && <p className="text-sm whitespace-pre-line">{rep.summary}</p>}
                  {rep.figures?.length > 0 && (
                    <div className="text-xs">
                      <strong>Figures (കണക്കുകൾ):</strong>{' '}
                      {rep.figures.map((f) => `${f.label}: ${f.count}`).join(' | ')}
                    </div>
                  )}
                  {rep.statuses?.length > 0 && (
                    <div className="text-xs">
                      <strong>Statuses (സ്റ്റാറ്റസുകൾ):</strong>{' '}
                      {rep.statuses.map((s) => `${s.label} (${s.status})`).join(' | ')}
                    </div>
                  )}
                  {rep.tables?.map((tbl, tIdx) => (
                    <div key={tIdx} className="mt-2">
                      {tbl.title && <p className="text-xs font-bold mb-1">{tbl.title}</p>}
                      <table className="w-full text-xs border-collapse border border-slate-300">
                        <thead>
                          <tr className="bg-slate-100">
                            {tbl.headers.map((h, hi) => (
                              <th key={hi} className="border border-slate-300 px-2 py-1 text-left">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tbl.rows.map((r, ri) => (
                            <tr key={ri}>
                              {r.map((c, ci) => (
                                <td key={ci} className="border border-slate-300 px-2 py-1">
                                  {c}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Interactive Screen UI ── */}
      <div className="no-print space-y-6">
        <PosterBanner />

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Personalized Profile Card + PDF Report Export Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
              <UserCheck className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {loading ? 'Loading profile...' : member?.fullName || 'Secretariat Member'}
                </h2>
                {designation && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {designation}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                {member?.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {member.phone}
                  </span>
                )}
                {member?.username && (
                  <span>
                    Username: <strong className="font-mono text-slate-700">{member.username}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* PDF Export Controls (Feature 12) */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <input
              type="date"
              value={pdfStartDate}
              onChange={(e) => setPdfStartDate(e.target.value)}
              title="PDF Start Date"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={pdfEndDate}
              onChange={(e) => setPdfEndDate(e.target.value)}
              title="PDF End Date"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            />
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
            >
              <FileDown className="h-4 w-4" />
              <span>Export PDF Report</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview & Attendance */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Attendance Rate</p>
                  <TrendingUp className="h-5 w-5 text-teal-600" />
                </div>
                <p className="text-3xl font-bold text-slate-900 mt-2">{summary.attendancePercentage}%</p>
                <p className="text-xs text-slate-500 mt-1">{summary.totalMarked} recorded day(s)</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Present</p>
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                </div>
                <p className="text-3xl font-bold text-emerald-700 mt-2">{summary.presentCount}</p>
                <p className="text-xs text-slate-500 mt-1">Days marked present</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Absent</p>
                  <XCircle className="h-5 w-5 text-rose-600" />
                </div>
                <p className="text-3xl font-bold text-rose-700 mt-2">{summary.absentCount}</p>
                <p className="text-xs text-slate-500 mt-1">Days marked absent</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Excused</p>
                  <Clock className="h-5 w-5 text-amber-500" />
                </div>
                <p className="text-3xl font-bold text-amber-600 mt-2">{summary.excusedCount}</p>
                <p className="text-xs text-slate-500 mt-1">Approved / excused days</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-teal-700" />
                  <h3 className="text-base font-bold text-slate-900">My Attendance History</h3>
                </div>

                <div className="flex items-center gap-1.5">
                  {['all', 'Present', 'Absent', 'Excused'].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setStatusFilter(filter)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        statusFilter === filter
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {filter === 'all' ? 'All' : filter}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="p-10 text-center text-sm text-slate-500">Loading attendance history...</div>
              ) : filteredHistory.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No attendance records found for this filter yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Type</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Last Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredHistory.map((item) => (
                        <tr key={item._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-semibold text-slate-800">{item.date}</td>
                          <td className="px-5 py-3.5">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {item.attendanceType || 'Secretariat'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">{renderStatusBadge(item.status)}</td>
                          <td className="px-5 py-3.5 text-right text-xs text-slate-500">
                            {item.markedAt ? new Date(item.markedAt).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Daily Reports (Feature 7) */}
        {activeTab === 'daily-reports' && (
          <DailyReportsPanel
            reports={dailyReports}
            onRefresh={() => loadDailyReportsOnly(dailyDateFilter)}
            dateFilter={dailyDateFilter}
            setDateFilter={setDailyDateFilter}
          />
        )}

        {/* Tab 3: President & General Secretary — View All Daily Reports (Feature 8) */}
        {activeTab === 'all-reports' && isPresidentOrGS && <AllDailyReportsPanel />}

        {/* Tab 4: Executive Secretary — Event-Wise Financial Management (Feature 9) */}
        {activeTab === 'finance' && isExecutiveSecretary && <ExecutiveFinancePanel />}

        {/* Tab 5: General Secretary — Events Count, Separate Attendance & Meeting Reports (Feature 10) */}
        {activeTab === 'gs-reports' && isGeneralSecretary && <GeneralSecretaryReportPanel />}
      </div>
    </PortalLayout>
  );
}
