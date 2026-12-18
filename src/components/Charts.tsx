import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCompactINR, formatINR, getSessionBucket } from '../lib/formatters.ts';
import type { TradeEntry } from '../types.ts';

export const EquityCurveChart: React.FC<{ trades: TradeEntry[] }> = ({ trades }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = useMemo(() => {
    const sorted = [...trades].sort((a, b) =>
      `${a.tradeDate} ${a.entryTime}`.localeCompare(`${b.tradeDate} ${b.entryTime}`),
    );
    let cumulative = 0;
    return sorted.map((t, index) => {
      cumulative += t.netPnl;
      return {
        index,
        date: t.tradeDate,
        symbol: t.symbol,
        netPnl: t.netPnl,
        cumulative,
      };
    });
  }, [trades]);

  if (points.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-xs text-slate-400">
        Log trades to plot your cumulative equity curve.
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padX = 48;
  const padY = 20;

  const vals = [0, ...points.map((p) => p.cumulative)];
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const span = Math.max(100, maxVal - minVal);

  const getX = (i: number) =>
    points.length === 1
      ? width / 2
      : padX + (i / (points.length - 1)) * (width - padX * 2);
  const getY = (val: number) =>
    padY + ((maxVal - val) / span) * (height - padY * 2);

  const zeroY = getY(0);
  const coords = points.map((p, i) => ({ x: getX(i), y: getY(p.cumulative), ...p }));
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${zeroY} L ${coords[0].x} ${zeroY} Z`
      : '';

  const finalEquity = points[points.length - 1].cumulative;
  const positive = finalEquity >= 0;
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {formatINR(activePoint.cumulative, true)}
          </span>
          <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
            {activePoint.date} · {activePoint.symbol} ({formatINR(activePoint.netPnl, true)})
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full overflow-visible">
        <defs>
          <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={positive ? '#0f766e' : '#dc2626'} stopOpacity="0.24" />
            <stop offset="100%" stopColor={positive ? '#0f766e' : '#dc2626'} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Zero baseline */}
        <line
          x1={padX}
          y1={zeroY}
          x2={width - padX}
          y2={zeroY}
          stroke="currentColor"
          strokeDasharray="4 4"
          className="text-slate-200 dark:text-slate-800"
        />
        <text
          x={padX - 6}
          y={zeroY + 4}
          textAnchor="end"
          className="fill-slate-400 font-mono text-[10px]"
        >
          ₹0
        </text>
        <text
          x={padX - 6}
          y={padY + 4}
          textAnchor="end"
          className="fill-slate-400 font-mono text-[10px]"
        >
          {formatCompactINR(maxVal)}
        </text>
        {minVal < 0 && (
          <text
            x={padX - 6}
            y={height - padY}
            textAnchor="end"
            className="fill-slate-400 font-mono text-[10px]"
          >
            {formatCompactINR(minVal)}
          </text>
        )}

        {coords.length > 1 && <path d={areaPath} fill="url(#equityGrad)" />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={positive ? '#0f766e' : '#dc2626'}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((pt, i) => (
          <g
            key={`${pt.date}-${pt.index}`}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === i ? 5 : 3.5}
              fill={pt.netPnl >= 0 ? '#16a34a' : '#dc2626'}
              stroke="white"
              strokeWidth="1.5"
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

export const DailyPnlBarChart: React.FC<{
  trades: TradeEntry[];
  onSelectDate: (date: string) => void;
  selectedDate: string;
}> = ({ trades, onSelectDate, selectedDate }) => {
  const days = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number }>();
    for (const t of trades) {
      const cur = map.get(t.tradeDate) ?? { pnl: 0, count: 0 };
      cur.pnl += t.netPnl;
      cur.count += 1;
      map.set(t.tradeDate, cur);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([date, info]) => ({ date, ...info }));
  }, [trades]);

  if (days.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center text-xs text-slate-400">
        No daily P&L records in the selected range.
      </div>
    );
  }

  const maxAbs = Math.max(500, ...days.map((d) => Math.abs(d.pnl)));

  return (
    <div className="space-y-2">
      <div className="flex h-44 items-end gap-2 pt-4">
        {days.map((d) => {
          const pct = Math.max(12, Math.round((Math.abs(d.pnl) / maxAbs) * 100));
          const isSelected = selectedDate === d.date;
          const isWin = d.pnl >= 0;
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => onSelectDate(isSelected ? '' : d.date)}
              title={`${d.date}: ${formatINR(d.pnl, true)} (${d.count} trades)`}
              className={`group flex flex-1 flex-col items-center justify-end gap-1.5 rounded-md p-1 transition-colors ${
                isSelected ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
              style={{ height: '100%' }}
            >
              <span className="hidden font-mono text-[10px] text-slate-500 group-hover:block dark:text-slate-400">
                {formatCompactINR(d.pnl)}
              </span>
              <div
                className={`w-full max-w-[28px] rounded-t-sm transition-all ${
                  isWin ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-red-600 dark:bg-red-500'
                }`}
                style={{ height: `${pct}%` }}
              />
              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {d.date.slice(5)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Click any date bar to filter dashboard & journal cards by that session.
      </p>
    </div>
  );
};

export const SessionTimeChart: React.FC<{ trades: TradeEntry[] }> = ({ trades }) => {
  const buckets = useMemo(() => {
    const order = [
      '09:15–10:30 Open',
      '10:30–12:30 Mid',
      '12:30–14:00 Noon',
      '14:00–15:30 Close',
    ];
    const map = new Map<string, { pnl: number; wins: number; count: number }>();
    for (const label of order) map.set(label, { pnl: 0, wins: 0, count: 0 });
    for (const t of trades) {
      const b = getSessionBucket(t.entryTime);
      const cur = map.get(b) ?? { pnl: 0, wins: 0, count: 0 };
      cur.pnl += t.netPnl;
      if (t.netPnl > 0) cur.wins += 1;
      cur.count += 1;
      map.set(b, cur);
    }
    return order.map((label) => ({ label, ...(map.get(label)!) }));
  }, [trades]);

  const maxAbs = Math.max(500, ...buckets.map((b) => Math.abs(b.pnl)));

  return (
    <div className="space-y-3">
      {buckets.map((b) => {
        const widthPct = b.count === 0 ? 0 : Math.max(6, Math.round((Math.abs(b.pnl) / maxAbs) * 100));
        const winRate = b.count > 0 ? Math.round((b.wins / b.count) * 100) : 0;
        return (
          <div key={b.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">{b.label}</span>
              <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                {b.count} trades · {winRate}% WR ·{' '}
                <strong
                  className={
                    b.pnl >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }
                >
                  {formatINR(b.pnl, true)}
                </strong>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${
                  b.pnl >= 0 ? 'bg-teal-700 dark:bg-teal-500' : 'bg-red-600 dark:bg-red-500'
                }`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const MindsetBreakdownChart: React.FC<{ trades: TradeEntry[] }> = ({ trades }) => {
  const rows = useMemo(() => {
    const map = new Map<string, { pnl: number; wins: number; count: number }>();
    for (const t of trades) {
      const cur = map.get(t.mindsetBefore) ?? { pnl: 0, wins: 0, count: 0 };
      cur.pnl += t.netPnl;
      if (t.netPnl > 0) cur.wins += 1;
      cur.count += 1;
      map.set(t.mindsetBefore, cur);
    }
    return Array.from(map.entries())
      .map(([mindset, stats]) => ({ mindset, ...stats }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  if (rows.length === 0) {
    return <p className="py-8 text-center text-xs text-slate-400">No mindset entries logged yet.</p>;
  }

  const maxAbs = Math.max(500, ...rows.map((r) => Math.abs(r.pnl)));

  return (
    <div className="space-y-3">
      {rows.map((r) => {
        const widthPct = Math.max(6, Math.round((Math.abs(r.pnl) / maxAbs) * 100));
        const winRate = Math.round((r.wins / r.count) * 100);
        return (
          <div key={r.mindset} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">{r.mindset}</span>
              <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                {r.count}x · {winRate}% WR ·{' '}
                <strong
                  className={
                    r.pnl >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }
                >
                  {formatINR(r.pnl, true)}
                </strong>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${
                  r.pnl >= 0 ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-red-600 dark:bg-red-500'
                }`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const MonthlyCalendarHeatmap: React.FC<{
  trades: TradeEntry[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}> = ({ trades, selectedDate, onSelectDate }) => {
  const initialDate = trades[0]?.tradeDate ?? new Date().toISOString().slice(0, 10);
  const [monthStr, setMonthStr] = useState(initialDate.slice(0, 7)); // YYYY-MM

  const dailyMap = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number }>();
    for (const t of trades) {
      const cur = map.get(t.tradeDate) ?? { pnl: 0, count: 0 };
      cur.pnl += t.netPnl;
      cur.count += 1;
      map.set(t.tradeDate, cur);
    }
    return map;
  }, [trades]);

  const [year, month] = monthStr.split('-').map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const startOffset = firstDay.getDay(); // 0=Sun
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthLabel = firstDay.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    setMonthStr(`${y}-${m}`);
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{monthLabel}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
          <div key={idx} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-12" />;
          }
          const dateKey = `${monthStr}-${String(day).padStart(2, '0')}`;
          const stat = dailyMap.get(dateKey);
          const isSelected = selectedDate === dateKey;

          let tone =
            'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300';
          if (stat) {
            tone =
              stat.pnl >= 0
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                : 'border-red-200 bg-red-50 text-red-900 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200';
          }

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(isSelected ? '' : dateKey)}
              className={`flex h-12 flex-col items-center justify-center rounded-lg border text-center transition-colors ${tone} ${
                isSelected ? 'ring-2 ring-teal-600' : ''
              }`}
            >
              <span className="text-[11px] font-medium leading-none">{day}</span>
              {stat && (
                <span className="mt-1 font-mono text-[10px] font-semibold leading-none tabular-nums">
                  {formatCompactINR(stat.pnl)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
