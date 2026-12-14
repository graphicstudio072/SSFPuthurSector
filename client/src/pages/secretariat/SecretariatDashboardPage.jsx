import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Phone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import PosterBanner from '../../components/PosterBanner';
import DailyReportsModule from '../../components/secretariat/DailyReportsModule';
import AttendanceTrackerPanel from '../../components/secretariat/AttendanceTrackerPanel';
import FinanceManagerPanel from '../../components/secretariat/FinanceManagerPanel';
import AIReportStudioPanel from '../../components/secretariat/AIReportStudioPanel';

export default function SecretariatDashboardPage() {
  const [data, setData] = useState(null);
  const [dailyReports, setDailyReports] = useState([]);
  const [dailyDateFilter, setDailyDateFilter] = useState('');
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

  async function handleShareWhatsApp(dateStr) {
    try {
      const { data: gen } = await api.get('/secretariat/reports/generate', {
        params: { reportType: 'combined', date: dateStr, includeFinance: 'true' },
      });
      const msg = gen?.aiFormatted?.whatsappMessage;
      if (msg) {
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to format WhatsApp message.');
    }
  }

  const member = data?.member;
  const designation = member?.designation || '';
  const isGeneralSecretary = designation === 'General Secretary';
  const isFinanceSecretary = designation === 'Finance Secretary';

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
    { id: 'overview', label: 'My Attendance', icon: UserCheck },
    { id: 'daily-reports', label: 'Daily Reports', icon: FileText },
    ...(isGeneralSecretary
      ? [{ id: 'attendance-tracker', label: 'Attendance Tracker', icon: ClipboardCheck }]
      : []),
    { id: 'finance', label: 'Finance Ledger', icon: Wallet },
    { id: 'ai-reports', label: 'AI Report & PDF Studio', icon: Sparkles },
  ];

  return (
    <PortalLayout pageTitle="Secretariat Member Dashboard">
      <div className="space-y-6">
        <div className="no-print">
          <PosterBanner />
        </div>

        {error && (
          <div className="no-print rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Personalized Profile Card */}
        <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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

          <div className="text-xs text-slate-500 sm:text-right">
            <p className="font-semibold text-slate-700">
              {isGeneralSecretary
                ? 'General Secretary Privileges Active'
                : isFinanceSecretary
                ? 'Finance Secretary Privileges Active'
                : 'Member View-Only Access'}
            </p>
            <p className="mt-0.5">Role-Based Access Control (RBAC) enforced</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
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

        {/* Tab 1: My Attendance Overview */}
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

        {/* Tab 2: Daily Reports (General Secretary creates/edits; others view-only) */}
        {activeTab === 'daily-reports' && (
          <DailyReportsModule
            reports={dailyReports}
            isGeneralSecretary={isGeneralSecretary}
            onRefresh={() => loadDailyReportsOnly(dailyDateFilter)}
            dateFilter={dailyDateFilter}
            setDateFilter={setDailyDateFilter}
            onShareWhatsApp={handleShareWhatsApp}
          />
        )}

        {/* Tab 3: Secretariat & Executive Attendance Tracker (General Secretary Only) */}
        {activeTab === 'attendance-tracker' && isGeneralSecretary && <AttendanceTrackerPanel />}

        {/* Tab 4: Finance Ledger (Finance Secretary creates/edits; others view-only) */}
        {activeTab === 'finance' && <FinanceManagerPanel isFinanceSecretary={isFinanceSecretary} />}

        {/* Tab 5: AI-Formatted Reports & Publication PDF Studio */}
        {activeTab === 'ai-reports' && (
          <AIReportStudioPanel isGeneralSecretary={isGeneralSecretary} />
        )}
      </div>
    </PortalLayout>
  );
}
