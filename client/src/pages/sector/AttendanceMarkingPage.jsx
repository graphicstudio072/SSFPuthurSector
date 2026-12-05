import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Save,
  X,
  XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';

export default function AttendanceMarkingPage() {
  const [units, setUnits] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedEventId, setSelectedEventId] = useState('');

  // Single-unit state
  const [rows, setRows] = useState([]);
  const [currentEvent, setCurrentEvent] = useState(null);
  const [alreadyMarked, setAlreadyMarked] = useState(false);

  // Bulk (All Units) state
  const [bulkUnits, setBulkUnits] = useState([]);

  const [loadingUnits, setLoadingUnits] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const isBulkMode = selectedUnitId === 'ALL';

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        setLoadingUnits(true);
        const [unitsRes, eventsRes] = await Promise.all([
          api.get('/sector/units'),
          api.get('/sector/events', { params: { activeOnly: 'true' } }),
        ]);
        const unitList = unitsRes.data.units || [];
        const eventList = eventsRes.data.events || [];
        if (active) {
          setUnits(unitList);
          setEvents(eventList);
          if (unitList.length > 0) setSelectedUnitId(unitList[0]._id);
          if (eventList.length > 0) setSelectedEventId(eventList[0]._id);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load data.');
      } finally {
        if (active) setLoadingUnits(false);
      }
    }
    loadInitial();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedUnitId || !selectedEventId) {
      setRows([]);
      setBulkUnits([]);
      setCurrentEvent(null);
      setAlreadyMarked(false);
      return;
    }

    let active = true;
    async function loadSheet() {
      try {
        setLoadingSheet(true);
        setError('');
        if (selectedUnitId === 'ALL') {
          const { data } = await api.get('/sector/attendance/bulk-sheet', {
            params: { eventId: selectedEventId },
          });
          if (active) {
            setBulkUnits(data.units || []);
            setCurrentEvent(data.event || null);
            setRows([]);
          }
        } else {
          const { data } = await api.get('/sector/attendance/sheet', {
            params: { unitId: selectedUnitId, eventId: selectedEventId },
          });
          if (active) {
            setRows(data.rows || []);
            setBulkUnits([]);
            setCurrentEvent(data.event || null);
            setAlreadyMarked(Boolean(data.alreadyMarked));
          }
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load attendance sheet.');
      } finally {
        if (active) setLoadingSheet(false);
      }
    }
    loadSheet();
    return () => { active = false; };
  }, [selectedUnitId, selectedEventId]);

  function toggleStatus(candidateId, newStatus) {
    setRows((prev) =>
      prev.map((row) => (row.candidateId === candidateId ? { ...row, status: newStatus } : row))
    );
  }

  function markAll(status) {
    if (isBulkMode) {
      setBulkUnits((prev) =>
        prev.map((u) => ({
          ...u,
          rows: u.rows.map((r) => ({ ...r, status })),
        }))
      );
    } else {
      setRows((prev) => prev.map((row) => ({ ...row, status })));
    }
  }

  function toggleBulkCandidate(unitId, candidateId, newStatus) {
    setBulkUnits((prev) =>
      prev.map((u) =>
        u.unitId === unitId
          ? {
              ...u,
              rows: u.rows.map((r) =>
                r.candidateId === candidateId ? { ...r, status: newStatus } : r
              ),
            }
          : u
      )
    );
  }

  function markBulkUnitAll(unitId, status) {
    setBulkUnits((prev) =>
      prev.map((u) =>
        u.unitId === unitId
          ? { ...u, rows: u.rows.map((r) => ({ ...r, status })) }
          : u
      )
    );
  }

  async function handleSave() {
    setError('');
    setNotice('');
    if (!selectedUnitId || !selectedEventId) {
      setError('Please select both a Unit (or All Units) and an active Event/Session before saving.');
      return;
    }

    try {
      setSaving(true);
      if (isBulkMode) {
        const unitSubmissions = bulkUnits
          .filter((u) => u.rows.length > 0)
          .map((u) => ({
            unitId: u.unitId,
            records: u.rows.map((r) => ({ candidateId: r.candidateId, status: r.status })),
          }));
        if (unitSubmissions.length === 0) {
          setError('No candidates registered across units yet.');
          return;
        }
        const { data } = await api.post('/sector/attendance/bulk', {
          eventId: selectedEventId,
          unitSubmissions,
        });
        setNotice(data.message || 'Bulk attendance saved across all units!');
      } else {
        if (rows.length === 0) {
          setError('No candidates registered in this unit yet.');
          return;
        }
        const payload = {
          eventId: selectedEventId,
          unitId: selectedUnitId,
          records: rows.map((r) => ({ candidateId: r.candidateId, status: r.status })),
        };
        const { data } = await api.post('/sector/attendance', payload);
        setAlreadyMarked(true);
        setNotice(
          `Attendance saved for "${data.attendance.eventName}" (${data.attendance.date})!`
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  }

  const bulkTotalCandidates = bulkUnits.reduce((sum, u) => sum + u.rows.length, 0);
  const bulkPresentCount = bulkUnits.reduce(
    (sum, u) => sum + u.rows.filter((r) => r.status === 'Present').length,
    0
  );
  const bulkAbsentCount = bulkTotalCandidates - bulkPresentCount;

  const presentCount = isBulkMode
    ? bulkPresentCount
    : rows.filter((r) => r.status === 'Present').length;
  const absentCount = isBulkMode
    ? bulkAbsentCount
    : rows.filter((r) => r.status === 'Absent').length;
  const totalCount = isBulkMode ? bulkTotalCandidates : rows.length;

  return (
    <PortalLayout pageTitle="Interactive Attendance Marking">
      {notice && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Session Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs mb-6">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Select Session &amp; Unit</h2>
            <p className="text-xs text-slate-500">
              Choose an active event/session and either a single unit or &ldquo;All Units (Bulk)&rdquo;
            </p>
          </div>
        </div>

        {events.length === 0 && !loadingUnits && (
          <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-2 text-sm text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>No active sessions available. Go to <strong>Events &amp; Sessions</strong> to create one first.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Active Session / Event *
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              disabled={loadingUnits || events.length === 0}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {events.length === 0 && <option value="">No active sessions</option>}
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title} — {ev.date}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Unit Scope *
            </label>
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              disabled={loadingUnits}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {units.length === 0 && <option value="">No units available</option>}
              {units.length > 0 && (
                <option value="ALL">All Units (Bulk Mark At Once)</option>
              )}
              {units.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.unitName} {u.uniqueId ? `(${u.uniqueId})` : u.unitCode ? `(${u.unitCode})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Attendance Marking Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-base font-bold text-slate-900">
              {isBulkMode
                ? `All Units Bulk Sheet (${bulkUnits.length} units, ${totalCount} candidates)`
                : `Candidates (${totalCount})`}
            </h3>
            {!isBulkMode && alreadyMarked && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Existing Record Loaded
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Present: {presentCount}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
              Absent: {absentCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => markAll('Present')}
              disabled={totalCount === 0 || loadingSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="h-4 w-4" />
              <span>{isBulkMode ? 'Mark All Units Present' : 'Mark All Present'}</span>
            </button>
            <button
              type="button"
              onClick={() => markAll('Absent')}
              disabled={totalCount === 0 || loadingSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              <span>{isBulkMode ? 'Mark All Units Absent' : 'Mark All Absent'}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || totalCount === 0 || loadingSheet || !selectedEventId}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold shadow-2xs cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>
                {saving
                  ? 'Saving...'
                  : isBulkMode
                  ? 'Save All Units Attendance'
                  : 'Save Attendance'}
              </span>
            </button>
          </div>
        </div>

        {loadingSheet ? (
          <div className="p-10 text-center text-slate-500 text-sm">Loading attendance sheet...</div>
        ) : !selectedEventId ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            Select an active Event/Session above to mark attendance.
          </div>
        ) : isBulkMode ? (
          bulkUnits.length === 0 ? (
            <div className="p-10 text-center text-slate-500 text-sm">No units found.</div>
          ) : (
            <div className="divide-y divide-slate-200">
              {bulkUnits.map((unit) => {
                const uPresent = unit.rows.filter((r) => r.status === 'Present').length;
                return (
                  <div key={unit.unitId} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="h-4 w-4 text-teal-700" />
                        <h4 className="font-bold text-slate-900 text-sm">{unit.unitName}</h4>
                        {unit.uniqueId && (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {unit.uniqueId}
                          </span>
                        )}
                        <span className="text-xs text-slate-500">
                          ({uPresent}/{unit.rows.length} Present)
                        </span>
                        {unit.alreadyMarked && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            Saved
                          </span>
                        )}
                      </div>

                      {unit.rows.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => markBulkUnitAll(unit.unitId, 'Present')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold border border-emerald-200 cursor-pointer"
                          >
                            Unit Present
                          </button>
                          <button
                            type="button"
                            onClick={() => markBulkUnitAll(unit.unitId, 'Absent')}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold border border-rose-200 cursor-pointer"
                          >
                            Unit Absent
                          </button>
                        </div>
                      )}
                    </div>

                    {unit.rows.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No candidates in this unit.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {unit.rows.map((row) => {
                          const isPresent = row.status === 'Present';
                          return (
                            <div
                              key={row.candidateId}
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-800 truncate">
                                  {row.name}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {row.designation}
                                </p>
                              </div>
                              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleBulkCandidate(unit.unitId, row.candidateId, 'Present')
                                  }
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                    isPresent
                                      ? 'bg-emerald-600 text-white'
                                      : 'text-slate-600 hover:bg-slate-100'
                                  }`}
                                >
                                  Present
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleBulkCandidate(unit.unitId, row.candidateId, 'Absent')
                                  }
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                    !isPresent
                                      ? 'bg-rose-600 text-white'
                                      : 'text-slate-600 hover:bg-slate-100'
                                  }`}
                                >
                                  Absent
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            No candidates registered in this unit yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((row, index) => {
              const isPresent = row.status === 'Present';
              return (
                <div
                  key={row.candidateId}
                  className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-6 shrink-0">{index + 1}.</span>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{row.name}</p>
                      <p className="text-xs text-slate-500">
                        {row.phone}
                        {row.designation && <span className="ml-2 text-teal-700 font-medium">• {row.designation}</span>}
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => toggleStatus(row.candidateId, 'Present')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        isPresent ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Present</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(row.candidateId, 'Absent')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        !isPresent ? 'bg-rose-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Absent</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {currentEvent && (
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
            <span>Session: <strong>{currentEvent.title}</strong> ({currentEvent.date})</span>
            <span>Changes are saved directly to MongoDB.</span>
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
