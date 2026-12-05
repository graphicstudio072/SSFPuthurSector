import { useState } from 'react';
import {
  FileText,
  Hash,
  Pencil,
  Plus,
  Save,
  Table2,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../api/axios';

function getTodayYMD() {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_REPORT = {
  date: getTodayYMD(),
  title: '',
  summary: '',
  figures: [],
  statuses: [],
  tables: [],
};

export default function DailyReportsPanel({ reports, onRefresh, dateFilter, setDateFilter }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_REPORT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_REPORT, date: getTodayYMD() });
    setError('');
    setFormOpen(true);
  }

  function openEdit(rep) {
    setEditingId(rep._id);
    setForm({
      date: rep.date,
      title: rep.title,
      summary: rep.summary || '',
      figures: rep.figures ? rep.figures.map((f) => ({ ...f })) : [],
      statuses: rep.statuses ? rep.statuses.map((s) => ({ ...s })) : [],
      tables: rep.tables
        ? rep.tables.map((t) => ({
            title: t.title || '',
            headers: [...(t.headers || [])],
            rows: (t.rows || []).map((r) => [...r]),
          }))
        : [],
    });
    setError('');
    setFormOpen(true);
  }

  // Numerical Figures (കണക്കുകൾ)
  function addFigure() {
    setForm((prev) => ({
      ...prev,
      figures: [...prev.figures, { label: '', count: 0 }],
    }));
  }
  function updateFigure(idx, key, val) {
    setForm((prev) => ({
      ...prev,
      figures: prev.figures.map((f, i) => (i === idx ? { ...f, [key]: val } : f)),
    }));
  }
  function removeFigure(idx) {
    setForm((prev) => ({
      ...prev,
      figures: prev.figures.filter((_, i) => i !== idx),
    }));
  }

  // Status Tags (സ്റ്റാറ്റസുകൾ)
  function addStatus() {
    setForm((prev) => ({
      ...prev,
      statuses: [...prev.statuses, { label: '', status: 'Pending' }],
    }));
  }
  function updateStatus(idx, key, val) {
    setForm((prev) => ({
      ...prev,
      statuses: prev.statuses.map((s, i) => (i === idx ? { ...s, [key]: val } : s)),
    }));
  }
  function removeStatus(idx) {
    setForm((prev) => ({
      ...prev,
      statuses: prev.statuses.filter((_, i) => i !== idx),
    }));
  }

  // Editable Tables
  function addTable() {
    setForm((prev) => ({
      ...prev,
      tables: [
        ...prev.tables,
        {
          title: 'Table ' + (prev.tables.length + 1),
          headers: ['Item', 'Details', 'Count'],
          rows: [['', '', '']],
        },
      ],
    }));
  }
  function removeTable(tIdx) {
    setForm((prev) => ({
      ...prev,
      tables: prev.tables.filter((_, i) => i !== tIdx),
    }));
  }
  function updateTableTitle(tIdx, title) {
    setForm((prev) => ({
      ...prev,
      tables: prev.tables.map((t, i) => (i === tIdx ? { ...t, title } : t)),
    }));
  }
  function updateHeader(tIdx, cIdx, val) {
    setForm((prev) => ({
      ...prev,
      tables: prev.tables.map((t, i) =>
        i === tIdx
          ? { ...t, headers: t.headers.map((h, hi) => (hi === cIdx ? val : h)) }
          : t
      ),
    }));
  }
  function addColumn(tIdx) {
    setForm((prev) => ({
      ...prev,
      tables: prev.tables.map((t, i) =>
        i === tIdx
          ? {
              ...t,
              headers: [...t.headers, `Column ${t.headers.length + 1}`],
              rows: t.rows.map((r) => [...r, '']),
            }
          : t
      ),
    }));
  }
  function addRow(tIdx) {
    setForm((prev) => ({
      ...prev,
      tables: prev.tables.map((t, i) =>
        i === tIdx ? { ...t, rows: [...t.rows, t.headers.map(() => '')] } : t
      ),
    }));
  }
  function removeRow(tIdx, rIdx) {
    setForm((prev) => ({
      ...prev,
      tables: prev.tables.map((t, i) =>
        i === tIdx ? { ...t, rows: t.rows.filter((_, ri) => ri !== rIdx) } : t
      ),
    }));
  }
  function updateCell(tIdx, rIdx, cIdx, val) {
    setForm((prev) => ({
      ...prev,
      tables: prev.tables.map((t, i) =>
        i === tIdx
          ? {
              ...t,
              rows: t.rows.map((r, ri) =>
                ri === rIdx ? r.map((c, ci) => (ci === cIdx ? val : c)) : r
              ),
            }
          : t
      ),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    if (!form.date || !form.title.trim()) {
      return setError('Date and report title are required.');
    }
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/secretariat/daily-reports/${editingId}`, form);
        setNotice('Daily report updated successfully.');
      } else {
        await api.post('/secretariat/daily-reports', form);
        setNotice('Daily report saved successfully.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save daily report.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(rep) {
    if (!window.confirm(`Delete daily report "${rep.title}" (${rep.date})?`)) return;
    try {
      await api.delete(`/secretariat/daily-reports/${rep._id}`);
      setNotice('Daily report deleted.');
      await onRefresh();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete daily report.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-700" />
            <span>My Daily Reports (ദൈനംദിന റിപ്പോർട്ട്)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Write daily reports with tables, numerical figures (കണക്കുകൾ), and status updates (സ്റ്റാറ്റസുകൾ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
            title="Filter by date"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Daily Report</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Daily Report Editor Form */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border-2 border-teal-200 p-6 shadow-md space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-bold text-slate-900">
              {editingId ? 'Edit Daily Report' : 'Write New Daily Report'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Report Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Unit Visit & Membership Drive Report"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Summary / Notes (Supports English &amp; Malayalam)
            </label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Write daily activities, notes, or remarks..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {/* Numerical Figures / Counts (കണക്കുകൾ) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Hash className="h-4 w-4 text-teal-700" />
                Numerical Figures / Counts (കണക്കുകൾ)
              </span>
              <button
                type="button"
                onClick={addFigure}
                className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold cursor-pointer"
              >
                + Add Figure
              </button>
            </div>
            {form.figures.map((fig, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={fig.label}
                  onChange={(e) => updateFigure(idx, 'label', e.target.value)}
                  placeholder="Label (e.g. Units Visited / അംഗങ്ങൾ)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <input
                  type="number"
                  value={fig.count}
                  onChange={(e) => updateFigure(idx, 'count', Number(e.target.value))}
                  placeholder="Count"
                  className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={() => removeFigure(idx)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Status Updates (സ്റ്റാറ്റസുകൾ) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Tag className="h-4 w-4 text-teal-700" />
                Status Tags / Updates (സ്റ്റാറ്റസുകൾ)
              </span>
              <button
                type="button"
                onClick={addStatus}
                className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold cursor-pointer"
              >
                + Add Status Item
              </button>
            </div>
            {form.statuses.map((st, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => updateStatus(idx, 'label', e.target.value)}
                  placeholder="Task / Activity name"
                  className="flex-1 min-w-44 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <select
                  value={st.status}
                  onChange={(e) => updateStatus(idx, 'status', e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Pending">Pending</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeStatus(idx)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Insertable / Editable Tables */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Table2 className="h-4 w-4 text-teal-700" />
                Custom Tables
              </span>
              <button
                type="button"
                onClick={addTable}
                className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold cursor-pointer"
              >
                + Insert Table
              </button>
            </div>

            {form.tables.map((tbl, tIdx) => (
              <div key={tIdx} className="bg-white rounded-xl border border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={tbl.title}
                    onChange={(e) => updateTableTitle(tIdx, e.target.value)}
                    placeholder="Table Title"
                    className="font-semibold text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => addColumn(tIdx)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold cursor-pointer"
                  >
                    + Col
                  </button>
                  <button
                    type="button"
                    onClick={() => addRow(tIdx)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold cursor-pointer"
                  >
                    + Row
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTable(tIdx)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr>
                        {tbl.headers.map((h, cIdx) => (
                          <th key={cIdx} className="p-1 border border-slate-200 bg-slate-50">
                            <input
                              type="text"
                              value={h}
                              onChange={(e) => updateHeader(tIdx, cIdx, e.target.value)}
                              className="w-full px-2 py-1 font-bold text-slate-700 bg-transparent focus:outline-none"
                            />
                          </th>
                        ))}
                        <th className="w-8 border border-slate-200 bg-slate-50" />
                      </tr>
                    </thead>
                    <tbody>
                      {tbl.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-1 border border-slate-200">
                              <input
                                type="text"
                                value={cell}
                                onChange={(e) => updateCell(tIdx, rIdx, cIdx, e.target.value)}
                                className="w-full px-2 py-1 text-slate-800 focus:outline-none"
                              />
                            </td>
                          ))}
                          <td className="p-1 border border-slate-200 text-center">
                            <button
                              type="button"
                              onClick={() => removeRow(tIdx, rIdx)}
                              className="text-rose-500 hover:text-rose-700"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Daily Report'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Submitted Daily Reports List */}
      {reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No daily reports submitted yet. Click &ldquo;New Daily Report&rdquo; to create your first report.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div key={rep._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                    {rep.date}
                  </span>
                  <h4 className="font-bold text-slate-900 text-base mt-1.5">{rep.title}</h4>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(rep)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                    title="Edit report"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rep)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    title="Delete report"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {rep.summary && (
                <p className="text-sm text-slate-700 whitespace-pre-line">{rep.summary}</p>
              )}

              {rep.figures?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {rep.figures.map((f, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold"
                    >
                      {f.label}: <strong className="text-teal-700">{f.count}</strong>
                    </span>
                  ))}
                </div>
              )}

              {rep.statuses?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {rep.statuses.map((s, i) => (
                    <span
                      key={i}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        s.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : s.status === 'In Progress'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {s.label}: {s.status}
                    </span>
                  ))}
                </div>
              )}

              {rep.tables?.map((tbl, tIdx) => (
                <div key={tIdx} className="overflow-x-auto border border-slate-200 rounded-xl">
                  {tbl.title && (
                    <p className="px-3 py-2 text-xs font-bold bg-slate-50 border-b border-slate-200 text-slate-800">
                      {tbl.title}
                    </p>
                  )}
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        {tbl.headers.map((h, hi) => (
                          <th key={hi} className="px-3 py-2 font-semibold text-slate-700">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tbl.rows.map((r, ri) => (
                        <tr key={ri}>
                          {r.map((c, ci) => (
                            <td key={ci} className="px-3 py-2 text-slate-700">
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
  );
}
