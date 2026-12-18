import React, { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import {
  computeDurationMinutes,
  exportTradesToCSV,
  formatDuration,
  formatINR,
} from '../lib/formatters.ts';
import {
  INDIAN_SEGMENTS,
  MINDSET_BEFORE_OPTIONS,
  type JournalFilters,
  type TradeEntry,
} from '../types.ts';

interface JournalViewProps {
  trades: TradeEntry[];
  filters: JournalFilters;
  onChangeFilters: (next: JournalFilters) => void;
  onAddTrade: () => void;
  onEditTrade: (trade: TradeEntry) => void;
  onDeleteTrade: (tradeId: number) => Promise<void>;
  onSeedSample: () => Promise<void>;
  seeding: boolean;
}

export const JournalView: React.FC<JournalViewProps> = ({
  trades,
  filters,
  onChangeFilters,
  onAddTrade,
  onEditTrade,
  onDeleteTrade,
  onSeedSample,
  seeding,
}) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    return trades.filter((t) => {
      if (filters.selectedDate && t.tradeDate !== filters.selectedDate) return false;
      if (filters.segment && t.segment !== filters.segment) return false;
      if (filters.mindset && t.mindsetBefore !== filters.mindset) return false;
      if (filters.direction && t.direction !== filters.direction) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay =
          `${t.symbol} ${t.strategy} ${t.exchange} ${t.mindsetBefore} ${t.mistakeTag} ${t.setupNotes} ${t.lessonsLearned}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [trades, filters]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await onDeleteTrade(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
            placeholder="Search symbol, setup, mindset, or notes..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.segment}
            onChange={(e) => onChangeFilters({ ...filters, segment: e.target.value })}
            className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">All Segments</option>
            {INDIAN_SEGMENTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filters.mindset}
            onChange={(e) => onChangeFilters({ ...filters, mindset: e.target.value })}
            className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">All Mindsets</option>
            {MINDSET_BEFORE_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => exportTradesToCSV(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onAddTrade}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Trade
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {trades.length === 0 ? 'No trades logged yet' : 'No trades match your filters'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {trades.length === 0
              ? 'Record your entry/exit times, net ₹ profit, and mindset to build your edge.'
              : 'Try clearing search terms or date filters.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            {trades.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedSample}
                className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {seeding ? 'Loading...' : 'Load Sample Journal'}
              </button>
            )}
            <button
              type="button"
              onClick={onAddTrade}
              className="min-h-[40px] rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
            >
              Log First Trade
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((trade) => {
              const isWin = trade.netPnl >= 0;
              const isExpanded = expandedId === trade.id;
              const mins = computeDurationMinutes(trade.entryTime, trade.exitTime);

              return (
                <div key={trade.id} className="p-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : trade.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {trade.symbol}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            trade.direction === 'LONG'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {trade.direction}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {trade.exchange} · {trade.segment} · {trade.strategy} ({trade.timeframe})
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums">
                          {trade.tradeDate} · {trade.entryTime}–{trade.exitTime} ({formatDuration(mins)})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Qty {trade.quantity} @ ₹{trade.entryPrice} → ₹{trade.exitPrice}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Mindset: {trade.mindsetBefore} ({trade.ruleScore}/5)
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p
                          className={`font-mono text-base font-bold tabular-nums ${
                            isWin
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {formatINR(trade.netPnl, true)}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                          Gross {formatINR(trade.grossPnl, true)} · Fee ₹{trade.charges}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditTrade(trade)}
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          aria-label={`Edit ${trade.symbol}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === trade.id}
                          onClick={() => handleDelete(trade.id)}
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          aria-label={`Delete ${trade.symbol}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-3 dark:border-slate-800">
                      <div>
                        <p className="font-medium text-slate-500 dark:text-slate-400">
                          Execution & Market Context
                        </p>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">
                          Discipline: {trade.mindsetDuring} · Mistake: {trade.mistakeTag}
                        </p>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                          Regime: {trade.marketCondition}
                          {trade.niftyLevel ? ` · NIFTY ${trade.niftyLevel}` : ''}
                          {trade.indiaVix ? ` · VIX ${trade.indiaVix}` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium text-slate-500 dark:text-slate-400">Setup Notes</p>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">
                          {trade.setupNotes || 'No pre-trade notes recorded.'}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium text-slate-500 dark:text-slate-400">
                          Lessons Learned
                        </p>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">
                          {trade.lessonsLearned || 'No post-trade lesson recorded yet.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
