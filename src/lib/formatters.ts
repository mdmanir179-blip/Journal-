import type { MarketPulseLog, TradeEntry } from '../types.ts';

export function formatINR(amount: number, showSign = false): string {
  const absVal = Math.abs(amount);
  const formatted = absVal.toLocaleString('en-IN', {
    minimumFractionDigits: absVal % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  if (amount < 0) return `-₹${formatted}`;
  if (showSign && amount > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}

export function formatCompactINR(amount: number): string {
  const sign = amount < 0 ? '-' : amount > 0 ? '+' : '';
  const abs = Math.abs(amount);
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}k`;
  return `${sign}₹${abs.toFixed(0)}`;
}

export function computeDurationMinutes(entryTime: string, exitTime: string): number {
  const [eh, em] = entryTime.split(':').map(Number);
  const [xh, xm] = exitTime.split(':').map(Number);
  if ([eh, em, xh, xm].some((v) => !Number.isFinite(v))) return 0;
  const start = eh * 60 + em;
  const end = xh * 60 + xm;
  return end >= start ? end - start : end + 1440 - start;
}

export function formatDuration(mins: number): string {
  if (mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function getISTTodayDate(): string {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  return ist.toISOString().slice(0, 10);
}

/**
 * Estimates Indian statutory + flat discount brokerage charges (Zerodha/Dhan style):
 * Brokerage + STT + Exchange Txn + SEBI + Stamp Duty + 18% GST
 */
export function estimateIndianCharges(params: {
  segment: string;
  entryPrice: number;
  exitPrice: number;
  quantity: number;
}): number {
  const { segment, entryPrice, exitPrice, quantity } = params;
  const buyValue = Math.max(0, entryPrice * quantity);
  const sellValue = Math.max(0, exitPrice * quantity);
  const turnover = buyValue + sellValue;
  if (turnover <= 0) return 0;

  let brokerage = 40; // flat Rs 20 buy + Rs 20 sell for F&O / Intraday
  let stt = 0;
  let txnRate = 0.0000325;

  if (segment.includes('Options')) {
    brokerage = 40;
    stt = sellValue * 0.001; // 0.1% on sell side premium
    txnRate = 0.0003503; // NSE options txn
  } else if (segment.includes('Futures')) {
    brokerage = Math.min(40, turnover * 0.0003);
    stt = sellValue * 0.0002;
    txnRate = 0.0000183;
  } else if (segment === 'Equity Intraday') {
    brokerage = Math.min(20, buyValue * 0.0003) + Math.min(20, sellValue * 0.0003);
    stt = sellValue * 0.00025;
    txnRate = 0.0000297;
  } else if (segment === 'Equity Swing') {
    brokerage = 0; // zero delivery brokerage at discount brokers
    stt = turnover * 0.001;
    txnRate = 0.0000297;
  }

  const exchangeTxn = turnover * txnRate;
  const sebiCharges = turnover * 0.000001;
  const stampDuty = buyValue * (segment === 'Equity Swing' ? 0.00015 : 0.00003);
  const gst = (brokerage + exchangeTxn + sebiCharges) * 0.18;

  return Math.round((brokerage + stt + exchangeTxn + sebiCharges + stampDuty + gst) * 100) / 100;
}

export function getSessionBucket(entryTime: string): string {
  const [hStr, mStr] = entryTime.split(':');
  const mins = Number(hStr) * 60 + Number(mStr);
  if (!Number.isFinite(mins)) return 'Other';
  if (mins < 630) return '09:15–10:30 Open';
  if (mins < 750) return '10:30–12:30 Mid';
  if (mins < 840) return '12:30–14:00 Noon';
  return '14:00–15:30 Close';
}

export function exportTradesToCSV(trades: TradeEntry[]): void {
  const headers = [
    'Date',
    'EntryTime',
    'ExitTime',
    'Symbol',
    'Exchange',
    'Segment',
    'Direction',
    'Strategy',
    'Timeframe',
    'Qty',
    'EntryPrice',
    'ExitPrice',
    'StopLoss',
    'Target',
    'GrossPnL_INR',
    'Charges_INR',
    'NetPnL_INR',
    'MindsetBefore',
    'MindsetDuring',
    'MistakeTag',
    'RuleScore',
    'MarketCondition',
    'NiftyLevel',
    'IndiaVIX',
    'SetupNotes',
    'LessonsLearned',
  ];

  const escape = (val: unknown) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };

  const rows = trades.map((t) =>
    [
      t.tradeDate,
      t.entryTime,
      t.exitTime,
      t.symbol,
      t.exchange,
      t.segment,
      t.direction,
      t.strategy,
      t.timeframe,
      t.quantity,
      t.entryPrice,
      t.exitPrice,
      t.stopLoss ?? '',
      t.targetPrice ?? '',
      t.grossPnl,
      t.charges,
      t.netPnl,
      t.mindsetBefore,
      t.mindsetDuring,
      t.mistakeTag,
      t.ruleScore,
      t.marketCondition,
      t.niftyLevel ?? '',
      t.indiaVix ?? '',
      t.setupNotes,
      t.lessonsLearned,
    ]
      .map(escape)
      .join(','),
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dalaldesk-trades-${getISTTodayDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface SmartInsight {
  title: string;
  detail: string;
  tone: 'positive' | 'caution' | 'neutral';
}

export function buildSmartInsights(
  trades: TradeEntry[],
  marketLogs: MarketPulseLog[],
): SmartInsight[] {
  if (trades.length === 0) {
    return [
      {
        title: 'Start your trading ledger',
        detail: 'Log your first NSE/BSE trade or load the sample journal to unlock time-of-day, mindset, and India VIX insights.',
        tone: 'neutral',
      },
    ];
  }

  const insights: SmartInsight[] = [];

  // 1. Best IST Session Window
  const sessionMap = new Map<string, { pnl: number; count: number }>();
  for (const t of trades) {
    const bucket = getSessionBucket(t.entryTime);
    const cur = sessionMap.get(bucket) ?? { pnl: 0, count: 0 };
    cur.pnl += t.netPnl;
    cur.count += 1;
    sessionMap.set(bucket, cur);
  }
  const bestSession = Array.from(sessionMap.entries()).sort((a, b) => b[1].pnl - a[1].pnl)[0];
  if (bestSession) {
    insights.push({
      title: `Strongest IST window: ${bestSession[0]}`,
      detail: `Generated ${formatINR(bestSession[1].pnl, true)} across ${bestSession[1].count} trade${bestSession[1].count > 1 ? 's' : ''}.`,
      tone: bestSession[1].pnl >= 0 ? 'positive' : 'caution',
    });
  }

  // 2. Mindset impact
  const calmTrades = trades.filter((t) =>
    ['Calm & Focused', 'Confident'].includes(t.mindsetBefore),
  );
  const impulsiveTrades = trades.filter((t) =>
    ['FOMO', 'Revenge', 'Overconfident', 'Anxious'].includes(t.mindsetBefore),
  );
  if (calmTrades.length > 0 && impulsiveTrades.length > 0) {
    const calmPnl = calmTrades.reduce((s, t) => s + t.netPnl, 0);
    const impPnl = impulsiveTrades.reduce((s, t) => s + t.netPnl, 0);
    insights.push({
      title: impPnl < 0 ? 'Emotional entries are dragging expectancy' : 'Mindset comparison',
      detail: `Calm/Focused trades netted ${formatINR(calmPnl, true)} (${calmTrades.length}) vs ${formatINR(impPnl, true)} (${impulsiveTrades.length}) on FOMO/Revenge/Anxious setups.`,
      tone: impPnl < 0 ? 'caution' : 'positive',
    });
  }

  // 3. India Market Pulse correlation
  if (marketLogs.length > 0) {
    const latest = marketLogs[0];
    const fiiFlow = latest.fiiNetCr >= 0 ? `FII net buyer (${formatCompactINR(latest.fiiNetCr * 10000000).replace('₹', '₹')} / ${latest.fiiNetCr} Cr)` : `FII net seller (${latest.fiiNetCr} Cr)`;
    insights.push({
      title: `Latest India Pulse (${latest.logDate}): ${latest.marketRegime}`,
      detail: `NIFTY ${latest.niftyClose.toLocaleString('en-IN')} · VIX ${latest.indiaVix.toFixed(2)} · PCR ${latest.niftyPcr.toFixed(2)} · ${fiiFlow}.`,
      tone: 'neutral',
    });
  }

  return insights.slice(0, 3);
}
