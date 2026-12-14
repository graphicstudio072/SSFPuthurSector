import { useState } from 'react';
import {
  FileText,
  MessageCircle,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../api/axios';

function getTodayYMD() {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_FORM = {
  date: getTodayYMD(),
  title: '',
  summary: '',
  decisions: '',
  remarks: '',
};

export default function DailyReportsModule({
  reports,
  isGeneralSecretary,
  onRefresh,
  dateFilter,
  setDateFilter,
  onShareWhatsApp,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function openNew() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, date: getTodayYMD() });
    setError('');
    setFormOpen(true);
  }

  function openEdit(rep) {
    setEditingId(rep._id);
    setForm({
      date: rep.date,
      title: rep.title || '',
      summary: rep.summary || '',
      decisions: rep.decisions || '',
      remarks: rep.remarks || '',
    });
    setError('');
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    if (!form.date || !form.title.trim()) {
      return setError('Date and Activity / Event Title are required.');
    }
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/secretariat/daily-reports/${editingId}`, form);
        setNotice('Daily report updated successfully.');
      } else {
        await api.post('/secretariat/daily-reports', form);
        setNotice('Daily report created successfully.');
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
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-700" />
            <span>Daily Reports</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isGeneralSecretary
              ? 'Create, edit, and share daily activity reports to WhatsApp.'
              : 'View-only access: Daily reports are managed by the General Secretary.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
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
          {isGeneralSecretary && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New Daily Report</span>
            </button>
          )}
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

      {isGeneralSecretary && formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border-2 border-teal-200 p-6 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-bold text-slate-900">
              {editingId ? 'Edit Daily Report' : 'Create Daily Report'}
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
                Activity / Event Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Sector Secretariat Review & Unit Visit"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Description / Summary
            </label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Describe the day's activities and outcomes..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Key Decisions
              </label>
              <textarea
                rows={2}
                value={form.decisions}
                onChange={(e) => setForm({ ...form, decisions: e.target.value })}
                placeholder="Resolutions or decisions taken..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Remarks
              </label>
              <textarea
                rows={2}
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                placeholder="Additional remarks or follow-up notes..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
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

      {reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No daily reports found for the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div key={rep._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                    {rep.date}
                  </span>
                  <h4 className="font-bold text-slate-900 text-base mt-1.5">{rep.title}</h4>
                </div>

                {isGeneralSecretary && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onShareWhatsApp(rep.date)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      title="Share Daily Report to WhatsApp"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Share to WhatsApp</span>
                    </button>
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
                )}
              </div>

              {rep.summary && (
                <p className="text-sm text-slate-700 whitespace-pre-line">{rep.summary}</p>
              )}

              {rep.decisions && (
                <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 px-3.5 py-2.5 text-xs text-emerald-950">
                  <strong>Key Decisions:</strong> {rep.decisions}
                </div>
              )}

              {rep.remarks && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700">
                  <strong>Remarks:</strong> {rep.remarks}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
