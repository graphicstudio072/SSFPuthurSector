import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2, Wallet } from 'lucide-react';
import api from '../../api/axios';

export default function ExecutiveFinancePanel() {
  const [data, setData] = useState({
    events: [],
    entries: [],
    eventSummaries: [],
    overall: { totalCredit: 0, totalDebit: 0, netBalance: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    eventId: '',
    type: 'Credit',
    amount: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
  });

  async function loadFinance() {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/secretariat/finance');
      setData(res.data);
      if (!form.eventId && res.data.events?.length > 0) {
        setForm((prev) => ({ ...prev, eventId: res.data.events[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load financial data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFinance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAddEntry(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      setSaving(true);
      const res = await api.post('/secretariat/finance', form);
      setNotice(res.data.message);
      setForm((prev) => ({ ...prev, amount: '', description: '' }));
      await loadFinance();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add financial entry.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this financial entry?')) return;
    try {
      await api.delete(`/secretariat/finance/${id}`);
      setNotice('Financial entry deleted.');
      await loadFinance();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete entry.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Overall Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Overall Total Credit</span>
            <ArrowDownLeft className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">
            ₹{data.overall.totalCredit.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Overall Total Debit</span>
            <ArrowUpRight className="h-5 w-5 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2">
            ₹{data.overall.totalDebit.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Overall Net Balance</span>
            <Wallet className="h-5 w-5 text-teal-700" />
          </div>
          <p
            className={`text-2xl font-bold mt-2 ${
              data.overall.netBalance >= 0 ? 'text-teal-800' : 'text-rose-700'
            }`}
          >
            ₹{data.overall.netBalance.toLocaleString()}
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Add Credit / Debit Entry Form */}
      <form
        onSubmit={handleAddEntry}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900">Add Event-Wise Financial Entry</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            required
            value={form.eventId}
            onChange={(e) => setForm({ ...form, eventId: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {data.events.length === 0 && <option value="">No events available</option>}
            {data.events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title} ({ev.date})
              </option>
            ))}
          </select>

          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-semibold"
          >
            <option value="Credit">Credit (+)</option>
            <option value="Debit">Debit (-)</option>
          </select>

          <input
            type="number"
            min="1"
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

          <button
            type="submit"
            disabled={saving || data.events.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{saving ? 'Adding...' : 'Add Entry'}</span>
          </button>
        </div>

        <input
          type="text"
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Description (e.g. Sponsorship received, Stage & sound expense...)"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
      </form>

      {/* Event-Wise Summary Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Event-Wise Financial Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3 text-right">Total Credit</th>
                <th className="px-5 py-3 text-right">Total Debit</th>
                <th className="px-5 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500">Loading...</td></tr>
              ) : data.eventSummaries.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500">No events found.</td></tr>
              ) : (
                data.eventSummaries.map((ev) => (
                  <tr key={ev.eventId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {ev.eventTitle}{' '}
                      <span className="text-xs font-normal text-slate-500">({ev.eventDate})</span>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                      ₹{ev.totalCredit.toLocaleString()}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-rose-700">
                      ₹{ev.totalDebit.toLocaleString()}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-bold ${
                        ev.balance >= 0 ? 'text-teal-800' : 'text-rose-700'
                      }`}
                    >
                      ₹{ev.balance.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* All Financial Entries */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Recent Entries</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {data.entries.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No financial entries recorded yet.</p>
          ) : (
            data.entries.map((entry) => (
              <div key={entry._id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-slate-900">{entry.description}</p>
                  <p className="text-xs text-slate-500">
                    {entry.eventTitle} &bull; {entry.date}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-bold text-sm ${
                      entry.type === 'Credit' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {entry.type === 'Credit' ? '+' : '-'}₹{entry.amount.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry._id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
