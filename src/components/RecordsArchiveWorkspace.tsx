import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  Download,
  FolderOpen,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { parseNumericAmount } from '../data/defaultData';
import { SavedArchiveBatch } from '../types';
import { exportRecordsToCsv } from '../utils/csvParser';
import { downloadBytesAsFile } from '../utils/pdfExporter';

const CHART_PALETTE = ['#7A1424', '#9B2C3E', '#C59B38', '#5B1020', '#8C6D23', '#A34857'];

function formatCompactPkr(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(Math.round(value));
}

function truncateBranchLabel(name: string, maxLen = 28): string {
  return name.length > maxLen ? `${name.slice(0, maxLen - 1)}…` : name;
}

interface RecordsArchiveWorkspaceProps {
  batches: SavedArchiveBatch[];
  onLoadBatch: (batch: SavedArchiveBatch) => void;
  onUpdateStatus: (batchId: string, status: SavedArchiveBatch['status']) => void;
  onDeleteBatch: (batchId: string) => void;
  onReExportBatchPdf: (batch: SavedArchiveBatch) => Promise<void>;
  onSaveCurrentBatch: () => void;
}

export const RecordsArchiveWorkspace: React.FC<RecordsArchiveWorkspaceProps> = ({
  batches,
  onLoadBatch,
  onUpdateStatus,
  onDeleteBatch,
  onReExportBatchPdf,
  onSaveCurrentBatch,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SavedArchiveBatch['status']>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.branchSummary.toLowerCase().includes(q) ||
        b.records.some((r) => r.chequeNo.toLowerCase().includes(q))
      );
    });
  }, [batches, search, statusFilter]);

  const branchSummaryData = useMemo(() => {
    const map = new Map<string, { branch: string; totalAmount: number; formCount: number }>();
    for (const batch of filtered) {
      for (const rec of batch.records) {
        const branchName = (rec.branch || '').trim() || 'Unspecified Branch';
        const amount = parseNumericAmount(rec.amountFigure);
        const existing = map.get(branchName);
        if (existing) {
          existing.totalAmount += amount;
          existing.formCount += 1;
        } else {
          map.set(branchName, { branch: branchName, totalAmount: amount, formCount: 1 });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [filtered]);

  const analyticsTotals = useMemo(() => {
    const totalAmount = branchSummaryData.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalForms = branchSummaryData.reduce((sum, b) => sum + b.formCount, 0);
    return {
      totalAmount,
      totalForms,
      branchCount: branchSummaryData.length,
    };
  }, [branchSummaryData]);

  const handleExportBatchCsv = (batch: SavedArchiveBatch) => {
    const csvStr = exportRecordsToCsv(batch.records);
    const bytes = new TextEncoder().encode(csvStr);
    downloadBytesAsFile(
      bytes,
      `${batch.name.replace(/[^a-z0-9-_]+/gi, '_')}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const renderStatusLabel = (status: SavedArchiveBatch['status']) => {
    if (status === 'Dispatched') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <Send className="w-3.5 h-3.5" /> Dispatched
        </span>
      );
    }
    if (status === 'Printed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A1424]">
          <CheckCircle2 className="w-3.5 h-3.5" /> Printed / Archived
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <Clock className="w-3.5 h-3.5" /> Prepared
      </span>
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Saved Batch Records &amp; Archive Log
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Stored privately in this browser · Reload any past batch to reprint forms, export PDFs, or track dispatch status
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveCurrentBatch}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#7A1424] text-white hover:bg-[#5E0F1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Archive className="w-4 h-4" />
          Save Current Batch Snapshot
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved batches by name, branch, or cheque no..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#7A1424]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['ALL', 'Prepared', 'Printed', 'Dispatched'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'ALL' ? `All (${batches.length})` : st}
            </button>
          ))}
        </div>
      </div>

      {/* Remittance Summary Analytics Chart by Branch */}
      {branchSummaryData.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Remittance Amount by Branch
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {analyticsTotals.branchCount}{' '}
                {analyticsTotals.branchCount === 1 ? 'branch' : 'branches'}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {analyticsTotals.totalForms}{' '}
                {analyticsTotals.totalForms === 1 ? 'form' : 'forms'}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {filtered.length}{' '}
                {filtered.length === 1 ? 'batch' : 'batches'}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-slate-500">Total Remittance</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#7A1424]">
                PKR {analyticsTotals.totalAmount.toLocaleString('en-PK')}
              </div>
            </div>
          </div>

          <div
            className="w-full"
            style={{ height: `${Math.max(220, Math.min(480, branchSummaryData.length * 44 + 44))}px` }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={branchSummaryData}
                layout="vertical"
                margin={{ top: 4, right: 28, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(val: number) => formatCompactPkr(val)}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="branch"
                  width={185}
                  tickFormatter={(val: string) => truncateBranchLabel(val, 26)}
                  tick={{ fill: '#334155', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#FAF8F7' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const entry = payload[0].payload as {
                      branch: string;
                      totalAmount: number;
                      formCount: number;
                    };
                    return (
                      <div className="bg-white border border-slate-200 rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                        <div className="font-semibold text-slate-900 max-w-[260px]">
                          {entry.branch}
                        </div>
                        <div className="font-mono font-semibold text-[#7A1424] tabular-nums">
                          PKR {entry.totalAmount.toLocaleString('en-PK')}
                        </div>
                        <div className="text-slate-500 tabular-nums">
                          {entry.formCount} {entry.formCount === 1 ? 'form' : 'forms'}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="totalAmount" radius={[0, 4, 4, 0]} maxBarSize={26}>
                  {branchSummaryData.map((entry, idx) => (
                    <Cell
                      key={entry.branch}
                      fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-3">
          <Archive className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-base font-semibold text-slate-900">
            {batches.length === 0 ? 'No saved batch records yet' : 'No matching batches found'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Batches are automatically recorded whenever you export an Archive PDF or print forms, or you can save a snapshot manually at any time.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3">Batch Name</th>
                  <th className="py-3 px-3">Date &amp; Time</th>
                  <th className="py-3 px-3">Branch</th>
                  <th className="py-3 px-3 text-right">Forms</th>
                  <th className="py-3 px-3 text-right">Total Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((batch) => (
                  <tr key={batch.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-medium text-slate-900">{batch.name}</div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">
                        Cheques:{' '}
                        {Array.from(new Set(batch.records.map((r) => r.chequeNo).filter(Boolean))).join(', ')}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {new Date(batch.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">{batch.branchSummary}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-slate-900">
                      {batch.recordCount}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-xs text-slate-900">
                      PKR {batch.totalAmount.toLocaleString('en-PK')}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        {renderStatusLabel(batch.status)}
                        <select
                          aria-label={`Change status for ${batch.name}`}
                          value={batch.status}
                          onChange={(e) =>
                            onUpdateStatus(batch.id, e.target.value as SavedArchiveBatch['status'])
                          }
                          className="text-xs border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-600"
                        >
                          <option value="Prepared">Prepared</option>
                          <option value="Printed">Printed</option>
                          <option value="Dispatched">Dispatched</option>
                        </select>
                      </div>
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoadBatch(batch)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" /> Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onReExportBatchPdf(batch)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#7A1424] text-white hover:bg-[#5E0F1B] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportBatchCsv(batch)}
                          className="px-2 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          title="Export batch CSV"
                        >
                          CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBatch(batch.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete saved record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
