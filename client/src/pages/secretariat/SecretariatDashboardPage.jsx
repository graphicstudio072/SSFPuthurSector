import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import PosterBanner from '../../components/PosterBanner';

export default function SecretariatDashboardPage() {
  const [data, setData] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        setLoading(true);
        setError('');
        const res = await api.get('/secretariat/dashboard');
        if (active) setData(res.data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load Secretariat Member dashboard.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const member = data?.member;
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

  return (
    <PortalLayout pageTitle="Secretariat Member Dashboard">
      <PosterBanner />

      {error && (
        <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Personalized Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <UserCheck className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {loading ? 'Loading profile...' : member?.fullName || 'Secretariat Member'}
              </h2>
              {member?.designation && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {member.designation}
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

        {summary.latestStatus && (
          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Latest Attendance ({summary.latestDate})
            </p>
            {renderStatusBadge(summary.latestStatus)}
          </div>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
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

      {/* Main Grid: Attendance History + Extensible Workspace Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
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

        {/* Clean Extensible Secretariat Workspace Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs h-fit space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Secretariat Workspace</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              SSF Puthoor Sector — Secretariat Member Portal
            </p>
          </div>
          <div className="rounded-xl bg-teal-50/60 border border-teal-200/80 p-4 text-xs text-teal-900 space-y-2">
            <p className="font-semibold">Synced Attendance Tracking</p>
            <p className="text-teal-800 leading-relaxed">
              Your attendance is updated directly by the Sector Admin. Contact the Sector Admin if any date needs correction or if you need your login credentials updated.
            </p>
          </div>
          <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
            Additional secretariat tools and modules will appear here.
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
