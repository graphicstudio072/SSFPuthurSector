import { useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import api from '../../api/axios';

export default function AllDailyReportsPanel() {
  const [reports, setReports] = useState([]);
  const [members, setMembers] = useState([]);
  const [memberId, setMemberId] = useState('all');
  const [date, setDate] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAllReports(filters = { memberId, date, search }) {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (filters.memberId && filters.memberId !== 'all') params.memberId = filters.memberId;
      if (filters.date) params.date = filters.date;
      if (filters.search && filters.search.trim()) params.search = filters.search.trim();

      const { data } = await api.get('/secretariat/all-daily-reports', { params });
      setReports(data.reports || []);
      setMembers(data.members || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load secretariat daily reports.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllReports({ memberId: 'all', date: '', search: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleFilterSubmit(e) {
    e.preventDefault();
    loadAllReports({ memberId, date, search });
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
        <div className="flex items-center gap-2.5 mb-4">
          <Users className="h-5 w-5 text-teal-700" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              All Secretariat Members&rsquo; Daily Reports
            </h3>
            <p className="text-xs text-slate-500">
              Review daily reports submitted across the Secretariat team
            </p>
          </div>
        </div>

        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="all">All Secretariat Members</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.fullName} ({m.designation})
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          />

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member or title..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={() => {
                setMemberId('all');
                setDate('');
                setSearch('');
                loadAllReports({ memberId: 'all', date: '', search: '' });
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading submitted reports...
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No daily reports match the selected filters.
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <div key={rep._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-teal-800">{rep.memberName}</span>
                  <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    {rep.memberDesignation}
                  </span>
                  <h4 className="font-bold text-slate-900 text-base mt-1">{rep.title}</h4>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                  {rep.date}
                </span>
              </div>

              {rep.summary && (
                <p className="text-sm text-slate-700 whitespace-pre-line">{rep.summary}</p>
              )}

              {rep.figures?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {rep.figures.map((f, i) => (
                    <span key={i} className="px-3 py-1 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold">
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
                          <th key={hi} className="px-3 py-2 font-semibold text-slate-700">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tbl.rows.map((r, ri) => (
                        <tr key={ri}>
                          {r.map((c, ci) => (
                            <td key={ci} className="px-3 py-2 text-slate-700">{c}</td>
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
