import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Save,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import api from '../../api/axios';

const CATEGORIES = [
  'Donations & Sponsorship',
  'Membership / Unit Fee',
  'Program & Event Expense',
  'Printing & Publicity',
  'Travel & Hospitality',
  'Office & Utilities',
  'Charity / Relief',
  'Other',
];

export default function FinanceManagerPanel({ isFinanceSecretary }) {
  const [data, setData] = useState({
    openingBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    closingBalance: 0,
    transactions: [],
    events: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    type: 'Income',
    category: CATEGORIES[0],
    description: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    eventId: '',
  });

  async function loadFinance() {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/secretariat/finance-entries');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load financial ledger.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFinance();
  }, []);

  function startEdit(tx) {
    setEditingId(tx._id);
    setForm({
      type: tx.type,
      category: tx.category,
      description: tx.description,
      amount: String(tx.amount),
      date: tx.date,
      eventId: '',
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm({
      type: 'Income',
      category: CATEGORIES[0],
      description: '',
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      eventId: '',
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      setSaving(true);
      if (editingId) {
        const res = await api.put(`/secretariat/finance-entries/${editingId}`, form);
        setNotice(res.data.message);
      } else {
        const res = await api.post('/secretariat/finance-entries', form);
        setNotice(res.data.message);
      }
      resetForm();
      await loadFinance();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save finance entry.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this financial entry?')) return;
    try {
      await api.delete(`/secretariat/finance-entries/${id}`);
      setNotice('Finance entry deleted.');
      await loadFinance();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete finance entry.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <p className="text-xs font-semibold uppercase text-slate-500">Opening Balance</p>
          <p className="text-2xl font-bold text-slate-800 mt-2">
            ₹{(data.openingBalance || 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-emerald-600">
            <span>Total Income</span>
            <ArrowDownLeft className="h-4 w-4" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">
            ₹{(data.totalIncome || 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-rose-600">
            <span>Total Expense</span>
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2">
            ₹{(data.totalExpense || 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-teal-700">
            <span>Closing Balance</span>
            <Wallet className="h-4 w-4" />
          </div>
          <p
            className={`text-2xl font-bold mt-2 ${
              data.closingBalance >= 0 ? 'text-teal-800' : 'text-rose-700'
            }`}
          >
            ₹{(data.closingBalance || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Finance Entry Form (Finance Secretary Only) */}
      {isFinanceSecretary ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Finance Entry' : 'Log New Finance Entry (Finance Secretary)'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-semibold"
            >
              <option value="Income">Income (+)</option>
              <option value="Expense">Expense (-)</option>
            </select>

            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="Amount (₹)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />

            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />

            <select
              value={form.eventId}
              onChange={(e) => setForm({ ...form, eventId: e.target.value })}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">General / No Event</option>
              {data.events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title} ({ev.date})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Description (e.g. Monthly collection, stage arrangement...)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{saving ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-xs font-medium text-slate-600">
          View-Only Access: Only the Finance Secretary can create, edit, or delete financial entries.
        </div>
      )}

      {/* Itemized Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Itemized Transactions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3 text-right">Amount</th>
                {isFinanceSecretary && <th className="px-5 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">Loading ledger...</td></tr>
              ) : data.transactions.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">No financial transactions logged yet.</td></tr>
              ) : (
                data.transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{tx.date}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-slate-700">{tx.category}</td>
                    <td className="px-5 py-3 text-slate-800">{tx.description}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          tx.type === 'Income'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-bold ${
                        tx.type === 'Income' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {tx.type === 'Income' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                    </td>
                    {isFinanceSecretary && (
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(tx)}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(tx._id)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
