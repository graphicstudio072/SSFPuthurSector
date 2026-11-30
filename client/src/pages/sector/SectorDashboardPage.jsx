import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Building2, CalendarCheck2, TrendingUp, Users } from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import PosterBanner from '../../components/PosterBanner';

export default function SectorDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    return () => { active = false; };
  }, []);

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
    </PortalLayout>
  );
}
