import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import {
  buildSmartInsights,
  computeDurationMinutes,
  formatDuration,
  formatINR,
} from '../lib/formatters.ts';
import {
  INDIAN_SEGMENTS,
  MINDSET_BEFORE_OPTIONS,
  type DateRangePreset,
  type JournalFilters,
  type MarketPulseLog,
  type TradeEntry,
  type TraderProfile,
} from '../types.ts';
import {
  DailyPnlBarChart,
  EquityCurveChart,
  MindsetBreakdownChart,
  MonthlyCalendarHeatmap,
  SessionTimeChart,
} from './Charts.tsx';

interface DashboardViewProps {
  trades: TradeEntry[];
  marketLogs: MarketPulseLog[];
  profile: TraderProfile | null;
  filters: JournalFilters;
  onChangeFilters: (next: JournalFilters) => void;
  onAddTrade: () => void;
  onEditTrade: (trade: TradeEntry) => void;
  onDeleteTrade: (tradeId: number) => Promise<void>;
  onSeedSample: () => Promise<void>;
  seeding: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  trades,
  marketLogs,
  profile,
  filters,
  onChangeFilters,
  onAddTrade,
  onEditTrade,
  onDeleteTrade,
  onSeedSample,
  seeding,
}) => {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const filteredTrades = useMemo(() => {
    const now = new Date();
    return trades.filter((t) => {
      if (filters.selectedDate && t.tradeDate !== filters.selectedDate) return false;
      if (filters.segment && t.segment !== filters.segment) return false;
      if (filters.mindset && t.mindsetBefore !== filters.mindset) return false;
      if (filters.direction && t.direction !== filters.direction) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay = `${t.symbol} ${t.strategy} ${t.mindsetBefore} ${t.setupNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.range !== 'all') {
        const dt = new Date(`${t.tradeDate}T00:00:00`);
        const diffDays = (now.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24);
        if (filters.range === '7d' && diffDays > 7) return false;
        if (filters.range === '30d' && diffDays > 30) return false;
        if (filters.range === 'month' && t.tradeDate.slice(0, 7) !== now.toISOString().slice(0, 7)) {
          return false;
        }
      }
      return true;
    });
  }, [trades, filters]);

  const metrics = useMemo(() => {
    const count = filteredTrades.length;
    const netPnl = filteredTrades.reduce((s, t) => s + t.netPnl, 0);
    const grossPnl = filteredTrades.reduce((s, t) => s + t.grossPnl, 0);
    const totalCharges = filteredTrades.reduce((s, t) => s + t.charges, 0);
    const wins = filteredTrades.filter((t) => t.netPnl > 0);
    const losses = filteredTrades.filter((t) => t.netPnl < 0);
    const winRate = count > 0 ? Math.round((wins.length / count) * 100) : 0;
    const winSum = wins.reduce((s, t) => s + t.netPnl, 0);
    const lossAbs = Math.abs(losses.reduce((s, t) => s + t.netPnl, 0));
    const profitFactor = lossAbs > 0 ? (winSum / lossAbs).toFixed(2) : winSum > 0 ? '∞' : '0.00';
    const avgRuleScore =
      count > 0
        ? (filteredTrades.reduce((s, t) => s + t.ruleScore, 0) / count).toFixed(1)
        : '0.0';
    const capital = profile?.tradingCapital ?? 500000;
    const roiPct = capital > 0 ? ((netPnl / capital) * 100).toFixed(2) : '0.00';

    return {
      count,
      netPnl,
      grossPnl,
      totalCharges,
      winRate,
      winsCount: wins.length,
      lossesCount: losses.length,
      profitFactor,
      avgRuleScore,
      roiPct,
    };
  }, [filteredTrades, profile]);

  const insights = useMemo(
    () => buildSmartInsights(filteredTrades, marketLogs),
    [filteredTrades, marketLogs],
  );

  const rangeButtons: { id: DateRangePreset; label: string }[] = [
    { id: 'all', label: 'All Time' },
    { id: 'month', label: 'This Month' },
    { id: '30d', label: '30 Days' },
    { id: '7d', label: '7 Days' },
  ];

  const hasActiveFilter =
    Boolean(filters.selectedDate) ||
    Boolean(filters.segment) ||
    Boolean(filters.mindset) ||
    Boolean(filters.direction) ||
    Boolean(filters.search) ||
    filters.range !== 'all';

  return (
    <div className="space-y-6">
      {/* Empty Onboarding Banner if user has 0 trades */}
      {trades.length === 0 && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Your trading journal is ready
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Log your first NSE/BSE trade or load sample Indian market entries to explore all charts and trends immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSample}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {seeding ? 'Loading Sample...' : 'Load Sample Indian Trades'}
            </button>
            <button
              type="button"
              onClick={onAddTrade}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Log First Trade
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {rangeButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => onChangeFilters({ ...filters, range: btn.id, selectedDate: '' })}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filters.range === btn.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.segment}
            onChange={(e) => onChangeFilters({ ...filters, segment: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">All Segments</option>
            {INDIAN_SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                {seg}
              </option>
            ))}
          </select>

          <select
            value={filters.mindset}
            onChange={(e) => onChangeFilters({ ...filters, mindset: e.target.value })}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="">All Mindsets</option>
            {MINDSET_BEFORE_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  search: '',
                  range: 'all',
                  selectedDate: '',
                  segment: '',
                  mindset: '',
                  direction: '',
                })
              }
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Realized P&L</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              metrics.netPnl >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatINR(metrics.netPnl, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {metrics.roiPct}% on capital · Charges {formatINR(metrics.totalCharges)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Win Rate</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.winRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {metrics.winsCount}W / {metrics.lossesCount}L across {metrics.count} trades
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Profit Factor</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.profitFactor}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Gross {formatINR(metrics.grossPnl, true)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Rule Discipline</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.avgRuleScore} / 5
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Average adherence across setups
          </p>
        </div>
      </div>

      {/* Primary Charts Row: Equity Curve + Daily P&L */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Cumulative Equity Trend
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Net ₹ after charges</span>
          </div>
          <EquityCurveChart trades={filteredTrades} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Daily P&L Bars
            </h3>
            {filters.selectedDate && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, selectedDate: '' })}
                className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                Clear {filters.selectedDate}
              </button>
            )}
          </div>
          <DailyPnlBarChart
            trades={trades}
            selectedDate={filters.selectedDate}
            onSelectDate={(d) => onChangeFilters({ ...filters, selectedDate: d })}
          />
        </section>
      </div>

      {/* Secondary Analytics Row: Calendar Heatmap + Time-of-Day + Mindset */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Date-Wise P&L Calendar
          </h3>
          <MonthlyCalendarHeatmap
            trades={trades}
            selectedDate={filters.selectedDate}
            onSelectDate={(d) => onChangeFilters({ ...filters, selectedDate: d })}
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              IST Session Time Trends
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">09:15–15:30</span>
          </div>
          <SessionTimeChart trades={filteredTrades} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Mindset vs Net P&L
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Psychology impact</span>
          </div>
          <MindsetBreakdownChart trades={filteredTrades} />
        </section>
      </div>

      {/* Smart Market Insights + Recent Date/Time Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Smart Desk Insights
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {insights.map((ins, i) => (
              <div key={i} className="py-3 first:pt-0 last:pb-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {ins.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {ins.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Journal Entries
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Tap any card to update
            </span>
          </div>
          {filteredTrades.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No trades match the current filters.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTrades.slice(0, 5).map((trade) => {
                const isWin = trade.netPnl >= 0;
                const mins = computeDurationMinutes(trade.entryTime, trade.exitTime);
                return (
                  <div
                    key={trade.id}
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50 first:pt-1 last:pb-1 dark:hover:bg-slate-800/50"
                  >
                    <button
                      type="button"
                      onClick={() => onEditTrade(trade)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        {trade.direction === 'LONG' ? (
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4 shrink-0 text-red-600" />
                        )}
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {trade.symbol}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {trade.tradeDate} · {trade.entryTime}–{trade.exitTime} ({formatDuration(mins)}) ·{' '}
                        {trade.mindsetBefore}
                      </p>
                    </button>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <p
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            isWin
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {formatINR(trade.netPnl, true)}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                          {trade.strategy}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={deletingId === trade.id}
                        onClick={async () => {
                          setDeletingId(trade.id);
                          try {
                            await onDeleteTrade(trade.id);
                          } finally {
                            setDeletingId(null);
                          }
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        aria-label={`Delete ${trade.symbol}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
