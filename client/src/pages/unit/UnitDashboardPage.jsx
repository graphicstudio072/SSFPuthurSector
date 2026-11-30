import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  Printer,
  Search,
  Users,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import PosterBanner from '../../components/PosterBanner';
import { downloadCsv } from '../../utils/csvExport';

export default function UnitDashboardPage() {
  const [data, setData] = useState(null);
  const [selectedAttendanceId, setSelectedAttendanceId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchDashboard(attendanceIdParam = selectedAttendanceId) {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (attendanceIdParam) params.attendanceId = attendanceIdParam;
      const res = await api.get('/unit/dashboard', { params });
      setData(res.data);
      if (!attendanceIdParam && res.data.summary?.selectedAttendanceId) {
        setSelectedAttendanceId(res.data.summary.selectedAttendanceId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load unit attendance data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboard('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleEventChange(e) {
    const newId = e.target.value;
    setSelectedAttendanceId(newId);
    fetchDashboard(newId);
  }

  const participants = (data?.participants || []).filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      (p.designation || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  function handleExportCsv() {
    if (!data) return;
    const eventLabel = data.summary?.selectedEventName || 'No-Event';
    const dateLabel = data.summary?.selectedDate || 'N-A';
    const unitCode = data.unit?.unitCode || 'UNIT';
    const headers = ['Candidate Name', 'Designation', 'Phone', 'Event', 'Date', 'Status'];
    const rows = participants.map((p) => [
      p.name,
      p.designation || '-',
      p.phone,
      eventLabel,
      dateLabel,
      p.status,
    ]);
    downloadCsv(`SSF_${unitCode}_Attendance_${dateLabel}.csv`, headers, rows);
  }

  function handlePrint() {
    window.print();
  }

  const summary = data?.summary || {
    totalMembers: 0,
    presentCount: 0,
    absentCount: 0,
    attendancePercentage: 0,
    selectedEventName: null,
    selectedDate: null,
  };

  return (
    <PortalLayout pageTitle="Unit Attendance Dashboard">
      {/* Poster Banners Carousel (Synced from Sector Admin) */}
      <PosterBanner />

      {/* Print-only Header */}
      <div className="print-only mb-6 border-b border-slate-300 pb-4">
        <h1 className="text-xl font-bold text-slate-900">SSF Puthoor Sector — Unit Attendance Report</h1>
        <p className="text-sm text-slate-700 mt-1">
          Unit: <strong>{data?.unit?.unitName}</strong> ({data?.unit?.unitCode}) | Event:{' '}
          <strong>{summary.selectedEventName || 'N/A'}</strong> | Date:{' '}
          <strong>{summary.selectedDate || 'N/A'}</strong>
        </p>
      </div>

      {/* Read-Only Notice */}
      <div className="no-print mb-6 rounded-xl bg-teal-50 border border-teal-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-teal-900">
          <Eye className="h-5 w-5 text-teal-700 shrink-0" />
          <p className="text-sm font-medium">
            <span className="font-semibold">View-Only Unit Access:</span> Showing attendance records
            strictly for <strong>{data?.unit?.unitName || 'your unit'}</strong>. Modifications are
            restricted to Sector Admins.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || participants.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!data}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print View</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Members
            </span>
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : summary.totalMembers}
          </p>
          <p className="mt-1 text-xs text-slate-500">Registered in {data?.unit?.unitCode || 'Unit'}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Present Count
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {loading ? '—' : summary.presentCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.selectedEventName
              ? `${summary.attendancePercentage}% attendance rate`
              : 'No attendance marked yet'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Absent Count
            </span>
            <div className="h-9 w-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <XCircle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-rose-600">
            {loading ? '—' : summary.absentCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.selectedDate ? `Session: ${summary.selectedDate}` : 'Select an event below'}
          </p>
        </div>
      </div>

      {/* Filters & Participant Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs print-container overflow-hidden">
        <div className="no-print p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Participant Attendance List</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {summary.selectedEventName
                ? `${summary.selectedEventName} — ${summary.selectedDate}`
                : 'No attendance events recorded for this unit yet.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Event / Date Filter */}
            <div className="relative">
              <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedAttendanceId}
                onChange={handleEventChange}
                className="pl-9 pr-8 py-2 rounded-xl border border-slate-300 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {(!data?.events || data.events.length === 0) && (
                  <option value="">No Events Available</option>
                )}
                {(data?.events || []).map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.eventName} ({ev.date})
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">All Statuses</option>
              <option value="Present">Present Only</option>
              <option value="Absent">Absent Only</option>
            </select>

            {/* Search */}
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 w-52"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Candidate Name</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Loading unit participants...
                  </td>
                </tr>
              ) : participants.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No matching participants found.
                  </td>
                </tr>
              ) : (
                participants.map((person, index) => (
                  <tr key={person._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-slate-400 font-medium">{index + 1}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{person.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{person.designation || 'Member'}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{person.phone}</td>
                    <td className="py-3.5 px-4 text-right">
                      {person.status === 'Present' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Present
                        </span>
                      ) : person.status === 'Absent' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <XCircle className="h-3.5 w-3.5" />
                          Absent
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          Not Marked
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PortalLayout>
  );
}
