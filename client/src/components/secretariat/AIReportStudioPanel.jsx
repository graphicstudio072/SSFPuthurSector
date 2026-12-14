import { useEffect, useState } from 'react';
import {
  FileDown,
  MessageCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import api from '../../api/axios';
import { usePortal } from '../../context/AuthContext';

export default function AIReportStudioPanel({ isGeneralSecretary }) {
  const { logoUrl } = usePortal();
  const [reportType, setReportType] = useState('combined');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [includeFinance, setIncludeFinance] = useState(true);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function generateReport(
    typeVal = reportType,
    dateVal = date,
    financeVal = includeFinance
  ) {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/secretariat/reports/generate', {
        params: {
          reportType: typeVal,
          date: dateVal,
          includeFinance: String(financeVal),
        },
      });
      setReportData(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate AI report.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    generateReport(reportType, date, includeFinance);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportType, date, includeFinance]);

  function handleWhatsAppShare() {
    const text = reportData?.aiFormatted?.whatsappMessage || '';
    if (!text) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  function handleExportPdf() {
    window.print();
  }

  const ai = reportData?.aiFormatted;
  const secAtt = reportData?.attendance?.secretariat;
  const execAtt = reportData?.attendance?.executive;
  const fin = reportData?.finance;

  return (
    <div className="space-y-6">
      {/* Controls Bar (Hidden in Print/PDF) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-teal-700" />
              <span>AI-Formatted Reports &amp; Publication PDF Studio</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Default AI formatting transforms MongoDB records into publication-ready prose with 100% factual accuracy.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => generateReport()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>

            {isGeneralSecretary && (
              <>
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  disabled={!reportData}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Share to WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={!reportData}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  <FileDown className="h-4 w-4" />
                  <span>Export Publication PDF</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
              Report Type
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-medium"
            >
              <option value="combined">Combined Daily + Attendance Report</option>
              <option value="daily">Daily Report</option>
              <option value="6month">6-Month Consolidated Report</option>
              <option value="12month">12-Month Consolidated Report</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
              {reportType === '6month' || reportType === '12month' ? 'End Date (Anchor)' : 'Report Date'}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeFinance}
                onChange={(e) => setIncludeFinance(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              <span>Include Finance Summary &amp; Transactions</span>
            </label>
          </div>
        </div>
      </div>

      {error && (
        <div className="no-print rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="no-print bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Formatting report with AI...
        </div>
      ) : reportData ? (
        /* ── Publication-Style Report Preview & Print/PDF Layout ── */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6 print:border-none print:shadow-none print:p-0">
          {/* Organization Header */}
          <div className="flex items-center justify-between border-b-2 border-teal-800 pb-4">
            <div className="flex items-center gap-3.5">
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt="SSF Puthoor Logo"
                  className="h-12 w-12 object-contain rounded-lg border border-slate-200 p-1"
                />
              )}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
                  SSF Puthoor Sector — Organizational Portal
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                  {reportData.reportLabel}
                </h2>
              </div>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Period: {reportData.dateLabel}</p>
              <p>Generated: {new Date().toLocaleDateString('en-IN')}</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-semibold text-[10px] border border-teal-200">
                AI-Formatted Official Report
              </span>
            </div>
          </div>

          {/* Summary Callout Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 break-inside-avoid">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <p className="text-[10px] font-bold uppercase text-slate-500">Daily Activities</p>
              <p className="text-xl font-bold text-slate-900 mt-1">
                {reportData.dailyReports?.length || 0}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
              <p className="text-[10px] font-bold uppercase text-emerald-700">Secretariat Attendance</p>
              <p className="text-xl font-bold text-emerald-800 mt-1">
                {secAtt?.attendancePercentage ?? 0}%
              </p>
            </div>
            <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-3.5">
              <p className="text-[10px] font-bold uppercase text-teal-700">Executive Attendance</p>
              <p className="text-xl font-bold text-teal-800 mt-1">
                {execAtt?.attendancePercentage ?? 0}%
              </p>
            </div>
            {includeFinance && fin && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">Closing Balance</p>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  ₹{(fin.closingBalance || 0).toLocaleString('en-IN')}
                </p>
              </div>
            )}
          </div>

          {/* AI Executive Summary & Narrative */}
          {ai && (
            <div className="space-y-4 break-inside-avoid">
              <div className="rounded-xl bg-teal-50/40 border border-teal-200/80 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-teal-800 mb-1.5">
                  Executive Summary
                </h4>
                <p className="text-sm text-slate-800 leading-relaxed">{ai.executiveSummary}</p>
              </div>

              {ai.keyHighlights?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                    Key Activity Highlights
                  </h4>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                    {ai.keyHighlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Key Decisions
                  </h4>
                  <p className="text-xs text-slate-700 whitespace-pre-line">{ai.decisionsSummary}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Attendance Overview
                  </h4>
                  <p className="text-xs text-slate-700">{ai.attendanceNarrative}</p>
                </div>
              </div>
            </div>
          )}

          {/* Attendance Tables (for Combined / 6-Month / 12-Month) */}
          {reportType !== 'daily' && (secAtt || execAtt) && (
            <div className="space-y-4 break-inside-avoid">
              <h4 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                Attendance Breakdown (Secretariat &amp; Executive)
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { title: 'Secretariat Attendance', data: secAtt },
                  { title: 'Executive Attendance', data: execAtt },
                ].map((block) => (
                  <div key={block.title} className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">{block.title}</span>
                      <span className="text-[11px] font-semibold text-slate-600">
                        P: {block.data?.presentCount || 0} | A: {block.data?.absentCount || 0} | E:{' '}
                        {block.data?.excusedCount || 0}
                      </span>
                    </div>
                    {block.data?.memberRows?.length > 0 ? (
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="px-3 py-2">Member</th>
                            <th className="px-3 py-2">Designation</th>
                            <th className="px-3 py-2 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {block.data.memberRows.map((mr) => (
                            <tr key={mr.memberId}>
                              <td className="px-3 py-2 font-medium text-slate-800">{mr.fullName}</td>
                              <td className="px-3 py-2 text-slate-500">{mr.designation}</td>
                              <td className="px-3 py-2 text-right font-semibold">{mr.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="p-4 text-xs text-slate-500">
                        Sessions Recorded: {block.data?.sessionsCount || 0} &bull; Overall Rate:{' '}
                        {block.data?.attendancePercentage || 0}%
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Financial Overview & Itemized Transactions */}
          {includeFinance && fin && (
            <div className="space-y-3 break-inside-avoid">
              <h4 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                Financial Summary &amp; Itemized Transactions
              </h4>
              {ai?.financialNarrative && (
                <p className="text-xs text-slate-700">{ai.financialNarrative}</p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-slate-500">Opening Balance</span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    ₹{fin.openingBalance.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-emerald-700">Total Income</span>
                  <p className="font-bold text-emerald-700 mt-0.5">
                    ₹{fin.totalIncome.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-rose-700">Total Expense</span>
                  <p className="font-bold text-rose-700 mt-0.5">
                    ₹{fin.totalExpense.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-slate-200">
                  <span className="text-teal-800">Closing Balance</span>
                  <p className="font-bold text-teal-800 mt-0.5">
                    ₹{fin.closingBalance.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {fin.transactions?.length > 0 && (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2">Description</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fin.transactions.map((tx) => (
                        <tr key={tx._id}>
                          <td className="px-3 py-2 font-mono">{tx.date}</td>
                          <td className="px-3 py-2">{tx.category}</td>
                          <td className="px-3 py-2">{tx.description}</td>
                          <td className="px-3 py-2 font-semibold">{tx.type}</td>
                          <td className="px-3 py-2 text-right font-bold">
                            {tx.type === 'Income' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Signature Blocks for General Secretary & Finance Secretary */}
          <div className="pt-8 mt-6 border-t border-slate-200 grid grid-cols-2 gap-8 break-inside-avoid">
            <div>
              <div className="h-10 border-b border-slate-400 w-48 mb-1.5" />
              <p className="text-xs font-bold text-slate-800">General Secretary</p>
              <p className="text-[11px] text-slate-500">SSF Puthoor Sector</p>
            </div>
            <div className="flex flex-col items-end">
              <div className="h-10 border-b border-slate-400 w-48 mb-1.5" />
              <p className="text-xs font-bold text-slate-800">Finance Secretary</p>
              <p className="text-[11px] text-slate-500">SSF Puthoor Sector</p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
