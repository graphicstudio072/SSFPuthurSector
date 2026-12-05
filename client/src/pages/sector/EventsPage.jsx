import { useEffect, useState } from 'react';
import { CalendarCheck2, Pencil, Plus, ToggleLeft, ToggleRight, Trash2, X } from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';

const INITIAL_FORM = { title: '', date: '', category: 'General', description: '', isActive: true };

function getTodayYMD() {
  return new Date().toISOString().slice(0, 10);
}

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...INITIAL_FORM, date: getTodayYMD() });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadEvents() {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/sector/events');
      setEvents(data.events || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadEvents(); }, []);

  function openCreate() {
    setEditingId(null);
    setForm({ ...INITIAL_FORM, date: getTodayYMD() });
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(ev) {
    setEditingId(ev._id);
    setForm({
      title: ev.title,
      date: ev.date,
      category: ev.category || 'General',
      description: ev.description || '',
      isActive: ev.isActive,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim() || !form.date) {
      setFormError('Event title and date are required.');
      return;
    }
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/sector/events/${editingId}`, form);
        setNotice(`Updated session "${form.title.trim()}".`);
      } else {
        await api.post('/sector/events', form);
        setNotice(`Created session "${form.title.trim()}".`);
      }
      setModalOpen(false);
      await loadEvents();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(ev) {
    try {
      await api.put(`/sector/events/${ev._id}`, { isActive: !ev.isActive });
      setNotice(`Session "${ev.title}" ${!ev.isActive ? 'reopened' : 'closed'}.`);
      await loadEvents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  }

  async function handleDelete(ev) {
    if (!window.confirm(`Delete session "${ev.title}"? This will also delete all linked attendance records.`)) return;
    try {
      await api.delete(`/sector/events/${ev._id}`);
      setNotice(`Deleted session "${ev.title}".`);
      await loadEvents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event.');
    }
  }

  return (
    <PortalLayout pageTitle="Events & Sessions Management">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Sessions / Programs / Events</h2>
          <p className="text-sm text-slate-500">Create and manage events that attendance is marked against.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-2xs cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          Create New Session
        </button>
      </div>

      {notice && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Session / Event</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-center">Units Marked</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-500">Loading sessions...</td></tr>
              ) : events.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-500">No sessions created yet. Create one to start marking attendance.</td></tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${ev.isActive ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-400'}`}>
                          <CalendarCheck2 className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{ev.title}</p>
                          {ev.description && <p className="text-xs text-slate-500 truncate max-w-xs">{ev.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700">{ev.date}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-sm font-bold text-slate-800">{ev.markedUnitsCount}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(ev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                          ev.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200'
                        }`}
                        title={ev.isActive ? 'Click to close this session' : 'Click to reopen this session'}
                      >
                        {ev.isActive ? <ToggleRight className="h-3.5 w-3.5" /> : <ToggleLeft className="h-3.5 w-3.5" />}
                        {ev.isActive ? 'Open' : 'Closed'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(ev)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                          title="Edit session"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          title="Delete session"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Session' : 'Create New Session'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Session / Event Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Sector Executive Meet"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Event Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="General">General</option>
                  <option value="Secretariat">Secretariat</option>
                  <option value="Executive">Executive</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Description (optional)</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  placeholder="Short description of the session"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  id="isActive"
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <label htmlFor="isActive" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Session is Active / Open for attendance marking
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer">
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
