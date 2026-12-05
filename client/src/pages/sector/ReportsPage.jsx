import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileBarChart2,
  Printer,
  RotateCcw,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';
import { downloadCsv } from '../../utils/csvExport';

export default function ReportsPage() {
  const [units, setUnits] = useState([]);
  const [events, setEvents] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [unitId, setUnitId] = useState('all');
  const [eventId, setEventId] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedIds, setExpandedIds] = useState(new Set());

  async function fetchReports(filters = { unitId, eventId, startDate, endDate }) {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (filters.unitId && filters.unitId !== 'all') params.unitId = filters.unitId;
      if (filters.eventId && filters.eventId !== 'all') {
        params.eventId = filters.eventId;
      }
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const { data } = await api.get('/sector/attendance', { params });
      const fetched = data.reports || [];
      setReports(fetched);
      if (fetched.length > 0 && expandedIds.size === 0) {
        setExpandedIds(new Set([fetched[0]._id]));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance reports.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const [unitsRes, eventsRes] = await Promise.all([
          api.get('/sector/units'),
          api.get('/sector/events'),
        ]);
        setUnits(unitsRes.data.units || []);
        setEvents(eventsRes.data.events || []);
      } catch {
        // non-blocking
      }
      await fetchReports({ unitId: 'all', eventId: 'all', startDate: '', endDate: '' });
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleApplyFilters(e) {
    e.preventDefault();
    fetchReports({ unitId, eventId, startDate, endDate });
  }

  function handleResetFilters() {
    const clean = { unitId: 'all', eventId: 'all', startDate: '', endDate: '' };
    setUnitId('all');
    setEventId('all');
    setStartDate('');
    setEndDate('');
    fetchReports(clean);
  }

  function toggleExpand(id) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleExportCsv() {
    if (reports.length === 0) return;
    const headers = [
      'Date',
      'Event Name',
      'Unit Name',
      'Unit Code',
      'Candidate Name',
      'Designation',
      'Phone',
      'Status',
    ];

    const rows = [];
    for (const sheet of reports) {
      for (const rec of sheet.records) {
        rows.push([
          sheet.date,
          sheet.eventName,
          sheet.unit?.unitName || 'Unknown',
          sheet.unit?.unitCode || '',
          rec.name,
          rec.designation || '-',
          rec.phone,
          rec.status,
        ]);
      }
    }

    downloadCsv(`SSF_Puthoor_Sector_Consolidated_Report.csv`, headers, rows);
  }

  const totalPresent = reports.reduce((acc, r) => acc + r.presentCount, 0);
  const totalAbsent = reports.reduce((acc, r) => acc + r.absentCount, 0);
  const totalMarks = totalPresent + totalAbsent;
  const avgPct = totalMarks > 0 ? Math.round((totalPresent / totalMarks) * 100) : 0;

  return (
    <PortalLayout pageTitle="Consolidated Attendance Reports">
      {/* Print-only Header */}
      <div className="print-only mb-6 border-b border-slate-300 pb-4">
        <h1 className="text-xl font-bold text-slate-900">
          SSF Puthoor Sector — Consolidated Attendance Report
        </h1>
        <p className="text-sm text-slate-700 mt-1">
          Sessions: <strong>{reports.length}</strong> | Present: <strong>{totalPresent}</strong> |
          Absent: <strong>{totalAbsent}</strong> | Overall Rate: <strong>{avgPct}%</strong>
        </p>
      </div>

      {/* Filters & Export Controls */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <FileBarChart2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Filter &amp; Export Reports</h2>
              <p className="text-xs text-slate-500">
                Filter attendance records by unit, event name, or date range
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={reports.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Export Consolidated CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={reports.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print View</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleApplyFilters} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="all">All Units</option>
            {units.map((u) => (
              <option key={u._id} value={u._id}>
                {u.unitName} ({u.unitCode})
              </option>
            ))}
          </select>

          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="all">All Created Events</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title} ({ev.date})
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="Start Date"
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title="End Date"
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="p-2 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="Reset filters"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
          <p className="text-xs text-slate-500 font-medium">Matched Sessions</p>
          <p className="text-xl font-bold text-slate-900 mt-0.5">{reports.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
          <p className="text-xs text-slate-500 font-medium">Total Present</p>
          <p className="text-xl font-bold text-emerald-700 mt-0.5">{totalPresent}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
          <p className="text-xs text-slate-500 font-medium">Total Absent</p>
          <p className="text-xl font-bold text-rose-600 mt-0.5">{totalAbsent}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
          <p className="text-xs text-slate-500 font-medium">Attendance Rate</p>
          <p className="text-xl font-bold text-teal-700 mt-0.5">{avgPct}%</p>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Report List */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Loading attendance reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            No attendance records found for the selected filters.
          </div>
        ) : (
          reports.map((sheet) => {
            const isOpen = expandedIds.has(sheet._id);
            return (
              <div
                key={sheet._id}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden print-container"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(sheet._id)}
                  className="w-full p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">{sheet.eventName}</h3>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                        {sheet.unit?.unitName || 'Unit'} ({sheet.unit?.unitCode || ''})
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Date: {sheet.date}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Present: {sheet.presentCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                      Absent: {sheet.absentCount}
                    </span>
                    <span className="text-sm font-bold text-teal-700 w-12 text-right">
                      {sheet.attendancePercentage}%
                    </span>
                    <span className="no-print text-slate-400">
                      {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </span>
                  </div>
                </button>

                {(isOpen || typeof window !== 'undefined') && (
                  <div className={`${isOpen ? 'block' : 'hidden print:block'} border-t border-slate-200`}>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <th className="py-2.5 px-4">#</th>
                            <th className="py-2.5 px-4">Candidate</th>
                            <th className="py-2.5 px-4">Designation</th>
                            <th className="py-2.5 px-4">Phone</th>
                            <th className="py-2.5 px-4 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {sheet.records.map((rec, i) => (
                            <tr key={`${sheet._id}-${rec.candidateId}-${i}`}>
                              <td className="py-2.5 px-4 text-slate-400">{i + 1}</td>
                              <td className="py-2.5 px-4 font-medium text-slate-900">{rec.name}</td>
                              <td className="py-2.5 px-4 text-slate-600">
                                {rec.designation || 'Member'}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-xs text-slate-600">
                                {rec.phone}
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <span
                                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                    rec.status === 'Present'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                                  }`}
                                >
                                  {rec.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </PortalLayout>
  );
}
