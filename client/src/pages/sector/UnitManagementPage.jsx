import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  KeyRound,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import PortalLayout from '../../components/PortalLayout';

const INITIAL_FORM = {
  unitName: '',
  uniqueId: '',
  adminUsername: '',
  adminPassword: '',
};

function generateUniqueUnitId(unitName = '') {
  const prefix = unitName
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'UNIT';
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SSF-${prefix}-${rand}`;
}

export default function UnitManagementPage() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  async function loadUnits() {
    try {
      setLoading(true);
      const { data } = await api.get('/sector/units');
      setUnits(data.units || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load units.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUnits();
  }, []);

  function openCreateModal() {
    setEditingUnit(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(unit) {
    setEditingUnit(unit);
    setForm({
      unitName: unit.unitName,
      uniqueId: unit.uniqueId || '',
      adminUsername: unit.unitAdmin?.username || '',
      adminPassword: '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!form.unitName.trim()) {
      setFormError('Unit name is required.');
      return;
    }

    try {
      setSaving(true);
      if (editingUnit) {
        await api.put(`/sector/units/${editingUnit._id}`, {
          unitName: form.unitName.trim(),
          uniqueId: form.uniqueId.trim().toUpperCase(),
          adminUsername: form.adminUsername.trim() || undefined,
          adminPassword: form.adminPassword || undefined,
        });
        setNotice(`Updated "${form.unitName.trim()}" successfully.`);
      } else {
        await api.post('/sector/units', {
          unitName: form.unitName.trim(),
          uniqueId: form.uniqueId.trim().toUpperCase() || undefined,
          adminUsername: form.adminUsername.trim() || undefined,
          adminPassword: form.adminPassword || undefined,
        });
        setNotice(`Created unit "${form.unitName.trim()}" successfully.`);
      }
      setModalOpen(false);
      await loadUnits();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save unit.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(unit) {
    const confirmed = window.confirm(
      `Delete "${unit.unitName}"? This will permanently remove its Unit Admin account, candidates, and attendance records.`
    );
    if (!confirmed) return;

    try {
      setError('');
      await api.delete(`/sector/units/${unit._id}`);
      setNotice(`Deleted "${unit.unitName}".`);
      await loadUnits();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete unit.');
    }
  }

  async function copyUsername(unit) {
    if (!unit.unitAdmin?.username) return;
    try {
      await navigator.clipboard.writeText(unit.unitAdmin.username);
      setCopiedId(unit._id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard restrictions
    }
  }

  return (
    <PortalLayout pageTitle="Unit Management & Credentials">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Units under SSF Puthoor Sector</h2>
          <p className="text-sm text-slate-500">
            Create units and generate or reset read-only Unit Admin login credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Unit</span>
        </button>
      </div>

      {notice && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Loading units...
          </div>
        ) : units.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            No units found. Click &ldquo;Add New Unit&rdquo; to create your first unit.
          </div>
        ) : (
          units.map((unit) => (
            <div
              key={unit._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{unit.unitName}</h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {unit.uniqueId ? (
                          <span className="inline-block text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                            ID: {unit.uniqueId}
                          </span>
                        ) : null}
                        {unit.unitCode ? (
                          <span className="inline-block text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {unit.unitCode}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-slate-400" />
                      Registered Candidates
                    </span>
                    <span className="font-bold text-slate-900">{unit.candidateCount}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <KeyRound className="h-4 w-4 text-slate-400" />
                      Unit Admin User
                    </span>
                    {unit.unitAdmin ? (
                      <button
                        type="button"
                        onClick={() => copyUsername(unit)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-semibold hover:bg-emerald-100 cursor-pointer"
                        title="Click to copy username"
                      >
                        <span>{unit.unitAdmin.username}</span>
                        {copiedId === unit._id ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3 text-emerald-600" />
                        )}
                      </button>
                    ) : (
                      <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                        Not Assigned
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(unit)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit / Credentials</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(unit)}
                  className="inline-flex items-center justify-center p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer"
                  title="Delete unit"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingUnit ? 'Edit Unit & Credentials' : 'Add New Unit'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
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
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Unit Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.unitName}
                  onChange={(e) => setForm({ ...form, unitName: e.target.value })}
                  placeholder="e.g. Unit D - Perinthalmanna"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Unique ID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.uniqueId}
                    onChange={(e) => setForm({ ...form, uniqueId: e.target.value.toUpperCase() })}
                    placeholder="e.g. SSF-PUTH-001"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, uniqueId: generateUniqueUnitId(form.unitName) })
                    }
                    className="px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Auto-Generate
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-teal-800 mb-2.5">
                  Unit Admin Login Credentials (Read-Only Account)
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Admin Username
                    </label>
                    <input
                      type="text"
                      value={form.adminUsername}
                      onChange={(e) => setForm({ ...form, adminUsername: e.target.value })}
                      placeholder="e.g. unitd_admin"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      {editingUnit
                        ? 'New Password (leave blank to keep current)'
                        : 'Admin Password'}
                    </label>
                    <input
                      type="password"
                      value={form.adminPassword}
                      onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                      placeholder={editingUnit ? '••••••••' : 'Minimum 4 characters'}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {saving ? 'Saving...' : editingUnit ? 'Save Changes' : 'Create Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
