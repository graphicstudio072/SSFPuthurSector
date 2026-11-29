import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';

const INITIAL_FORM = {
  name: '',
  phone: '',
  designation: '',
  unitId: '',
};

export default function CandidatesPage() {
  const [units, setUnits] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [unitFilter, setUnitFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  async function loadInitial() {
    try {
      setLoading(true);
      const [unitsRes, candRes] = await Promise.all([
        api.get('/sector/units'),
        api.get('/sector/candidates'),
      ]);
      const fetchedUnits = unitsRes.data.units || [];
      setUnits(fetchedUnits);
      setCandidates(candRes.data.candidates || []);
      if (fetchedUnits.length > 0 && !form.unitId) {
        setForm((prev) => ({ ...prev, unitId: fetchedUnits[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load candidates.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshCandidates() {
    const { data } = await api.get('/sector/candidates');
    setCandidates(data.candidates || []);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!form.name.trim() || !form.phone.trim() || !form.unitId) {
      setError('Candidate name, phone number, and unit are required.');
      return;
    }

    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/sector/candidates/${editingId}`, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          designation: form.designation.trim(),
          unitId: form.unitId,
        });
        setNotice(`Updated candidate "${form.name.trim()}".`);
        setEditingId(null);
      } else {
        await api.post('/sector/candidates', {
          name: form.name.trim(),
          phone: form.phone.trim(),
          designation: form.designation.trim(),
          unitId: form.unitId,
        });
        setNotice(`Registered "${form.name.trim()}" successfully.`);
      }
      setForm((prev) => ({ ...INITIAL_FORM, unitId: prev.unitId || units[0]?._id || '' }));
      await refreshCandidates();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save candidate.');
    } finally {
      setSaving(false);
    }
  }

  function startEdit(c) {
    setEditingId(c._id);
    setForm({
      name: c.name,
      phone: c.phone,
      designation: c.designation || '',
      unitId: c.unitId?._id || c.unitId || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm((prev) => ({ ...INITIAL_FORM, unitId: prev.unitId || units[0]?._id || '' }));
  }

  async function handleDelete(c) {
    if (!window.confirm(`Remove candidate "${c.name}"?`)) return;
    try {
      await api.delete(`/sector/candidates/${c._id}`);
      setNotice(`Removed candidate "${c.name}".`);
      await refreshCandidates();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete candidate.');
    }
  }

  const filteredCandidates = candidates.filter((c) => {
    const matchesUnit =
      unitFilter === 'all' || String(c.unitId?._id || c.unitId) === String(unitFilter);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.designation || '').toLowerCase().includes(q);
    return matchesUnit && matchesSearch;
  });

  return (
    <PortalLayout pageTitle="Candidate Registration & Directory">
      {notice && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Registration Form */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Candidate' : 'Register Candidate'}
              </h2>
              <p className="text-xs text-slate-500">Assign member to a unit under Puthoor Sector</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Select Unit *
              </label>
              <select
                required
                value={form.unitId}
                onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">-- Choose Unit --</option>
                {units.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.unitName} ({u.unitCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Muhammed Ameen"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. 9847012345"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Designation (Optional)
              </label>
              <input
                type="text"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                placeholder="e.g. Unit Secretary, Member"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {saving ? 'Saving...' : editingId ? 'Update Candidate' : 'Register Candidate'}
                </span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Directory Table */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Registered Candidates ({filteredCandidates.length})
              </h2>
              <p className="text-xs text-slate-500">Filter by unit or search by name/phone</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="all">All Units</option>
                {units.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.unitName}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search candidates..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 w-48"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-500">
                      Loading candidates...
                    </td>
                  </tr>
                ) : filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-500">
                      No candidates match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{c.name}</p>
                        <p className="text-xs text-slate-500">{c.designation || 'Member'}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200">
                          {c.unitId?.unitName || 'Unassigned'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">{c.phone}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(c)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-teal-50 hover:text-teal-700 transition-colors cursor-pointer"
                            title="Edit candidate"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                            title="Delete candidate"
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
      </div>
    </PortalLayout>
  );
}
