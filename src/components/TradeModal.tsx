import React, { useEffect, useState } from 'react';
import { Calculator, Trash2, X } from 'lucide-react';
import {
  computeDurationMinutes,
  estimateIndianCharges,
  formatDuration,
  formatINR,
  getISTTodayDate,
} from '../lib/formatters.ts';
import {
  INDIAN_EXCHANGES,
  INDIAN_SEGMENTS,
  MARKET_CONDITIONS,
  MINDSET_BEFORE_OPTIONS,
  MINDSET_DURING_OPTIONS,
  MISTAKE_TAGS,
  TIMEFRAMES,
  TRADING_STRATEGIES,
  type TradeEntry,
} from '../types.ts';

interface TradeModalProps {
  open: boolean;
  editingTrade: TradeEntry | null;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, tradeId?: number) => Promise<void>;
  onDelete?: (tradeId: number) => Promise<void>;
}

const QUICK_SYMBOLS = [
  'NIFTY 24800 CE',
  'BANKNIFTY 52800 PE',
  'SENSEX 81600 CE',
  'RELIANCE',
  'HDFCBANK',
  'TATAMOTORS',
  'INFY',
  'ICICIBANK',
];

export const TradeModal: React.FC<TradeModalProps> = ({
  open,
  editingTrade,
  onClose,
  onSave,
  onDelete,
}) => {
  const [tradeDate, setTradeDate] = useState(getISTTodayDate());
  const [entryTime, setEntryTime] = useState('09:20');
  const [exitTime, setExitTime] = useState('10:05');
  const [symbol, setSymbol] = useState('');
  const [exchange, setExchange] = useState('NFO');
  const [segment, setSegment] = useState('Index Options');
  const [direction, setDirection] = useState<'LONG' | 'SHORT'>('LONG');
  const [strategy, setStrategy] = useState('ORB Breakout');
  const [timeframe, setTimeframe] = useState('5m');
  const [quantity, setQuantity] = useState('75');
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [charges, setCharges] = useState('58');
  const [mindsetBefore, setMindsetBefore] = useState('Calm & Focused');
  const [mindsetDuring, setMindsetDuring] = useState('Followed Plan');
  const [mistakeTag, setMistakeTag] = useState('None');
  const [ruleScore, setRuleScore] = useState(5);
  const [confidenceScore, setConfidenceScore] = useState(4);
  const [marketCondition, setMarketCondition] = useState('Bullish Trend');
  const [niftyLevel, setNiftyLevel] = useState('');
  const [indiaVix, setIndiaVix] = useState('');
  const [setupNotes, setSetupNotes] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTrade) {
      setTradeDate(editingTrade.tradeDate);
      setEntryTime(editingTrade.entryTime);
      setExitTime(editingTrade.exitTime);
      setSymbol(editingTrade.symbol);
      setExchange(editingTrade.exchange);
      setSegment(editingTrade.segment);
      setDirection(editingTrade.direction === 'SHORT' ? 'SHORT' : 'LONG');
      setStrategy(editingTrade.strategy);
      setTimeframe(editingTrade.timeframe);
      setQuantity(String(editingTrade.quantity));
      setEntryPrice(String(editingTrade.entryPrice));
      setExitPrice(String(editingTrade.exitPrice));
      setStopLoss(editingTrade.stopLoss !== null ? String(editingTrade.stopLoss) : '');
      setTargetPrice(editingTrade.targetPrice !== null ? String(editingTrade.targetPrice) : '');
      setCharges(String(editingTrade.charges));
      setMindsetBefore(editingTrade.mindsetBefore);
      setMindsetDuring(editingTrade.mindsetDuring);
      setMistakeTag(editingTrade.mistakeTag);
      setRuleScore(editingTrade.ruleScore);
      setConfidenceScore(editingTrade.confidenceScore);
      setMarketCondition(editingTrade.marketCondition);
      setNiftyLevel(editingTrade.niftyLevel !== null ? String(editingTrade.niftyLevel) : '');
      setIndiaVix(editingTrade.indiaVix !== null ? String(editingTrade.indiaVix) : '');
      setSetupNotes(editingTrade.setupNotes);
      setLessonsLearned(editingTrade.lessonsLearned);
    } else {
      setTradeDate(getISTTodayDate());
      setEntryTime('09:20');
      setExitTime('10:05');
      setSymbol('');
      setExchange('NFO');
      setSegment('Index Options');
      setDirection('LONG');
      setStrategy('ORB Breakout');
      setTimeframe('5m');
      setQuantity('75');
      setEntryPrice('');
      setExitPrice('');
      setStopLoss('');
      setTargetPrice('');
      setCharges('58');
      setMindsetBefore('Calm & Focused');
      setMindsetDuring('Followed Plan');
      setMistakeTag('None');
      setRuleScore(5);
      setConfidenceScore(4);
      setMarketCondition('Bullish Trend');
      setNiftyLevel('');
      setIndiaVix('');
      setSetupNotes('');
      setLessonsLearned('');
    }
  }, [open, editingTrade]);

  if (!open) return null;

  const qtyNum = Math.max(1, Number(quantity) || 1);
  const entNum = Number(entryPrice) || 0;
  const exNum = Number(exitPrice) || 0;
  const chgNum = Math.max(0, Number(charges) || 0);
  const grossPnl =
    direction === 'LONG' ? (exNum - entNum) * qtyNum : (entNum - exNum) * qtyNum;
  const netPnl = grossPnl - chgNum;
  const durationMins = computeDurationMinutes(entryTime, exitTime);

  const handleEstimateCharges = () => {
    const est = estimateIndianCharges({
      segment,
      entryPrice: entNum,
      exitPrice: exNum,
      quantity: qtyNum,
    });
    setCharges(String(est));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!symbol.trim()) {
      setError('Please enter a symbol or F&O contract name.');
      return;
    }
    if (!entryPrice || !exitPrice) {
      setError('Please enter both entry and exit prices.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          tradeDate,
          entryTime,
          exitTime,
          symbol: symbol.trim().toUpperCase(),
          exchange,
          segment,
          direction,
          strategy,
          timeframe,
          quantity: qtyNum,
          entryPrice: entNum,
          exitPrice: exNum,
          stopLoss: stopLoss ? Number(stopLoss) : null,
          targetPrice: targetPrice ? Number(targetPrice) : null,
          charges: chgNum,
          grossPnl: Number(grossPnl.toFixed(2)),
          netPnl: Number(netPnl.toFixed(2)),
          mindsetBefore,
          mindsetDuring,
          mistakeTag,
          ruleScore,
          confidenceScore,
          marketCondition,
          niftyLevel: niftyLevel ? Number(niftyLevel) : null,
          indiaVix: indiaVix ? Number(indiaVix) : null,
          setupNotes,
          lessonsLearned,
        },
        editingTrade?.id,
      );
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save trade.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingTrade ? `Edit Trade · ${editingTrade.symbol}` : 'Log Indian Market Trade'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Record entry/exit IST time, net ₹ P&L, charges, and trader mindset.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Quick Symbols */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              Quick NSE / BSE Symbols
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setSymbol(sym)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    symbol === sym
                      ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-500 dark:bg-teal-950 dark:text-teal-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          {/* Section 1: Instrument & Timing */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Symbol / Contract *
              </label>
              <input
                type="text"
                required
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder="e.g. NIFTY 24800 CE or RELIANCE"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm uppercase text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Exchange
              </label>
              <select
                value={exchange}
                onChange={(e) => setExchange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {INDIAN_EXCHANGES.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Segment
              </label>
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {INDIAN_SEGMENTS.map((seg) => (
                  <option key={seg} value={seg}>
                    {seg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Trade Date *
              </label>
              <input
                type="date"
                required
                value={tradeDate}
                onChange={(e) => setTradeDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Entry Time (IST) *
              </label>
              <input
                type="time"
                required
                value={entryTime}
                onChange={(e) => setEntryTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Exit Time (IST) *
              </label>
              <input
                type="time"
                required
                value={exitTime}
                onChange={(e) => setExitTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Direction
              </label>
              <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {(['LONG', 'SHORT'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setDirection(dir)}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      direction === dir
                        ? dir === 'LONG'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-red-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Execution & P&L */}
          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Execution & P&L ({formatDuration(durationMins)} held)
              </h3>
              <div className="font-mono text-sm tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">Net P&L: </span>
                <strong
                  className={
                    netPnl >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }
                >
                  {formatINR(netPnl, true)}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Quantity / Total Units *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Entry Price (₹) *
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  required
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Exit Price (₹) *
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  required
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Charges & STT (₹)
                  </label>
                  <button
                    type="button"
                    onClick={handleEstimateCharges}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline dark:text-teal-400"
                  >
                    <Calculator className="h-3 w-3" />
                    Auto
                  </button>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={charges}
                  onChange={(e) => setCharges(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Stop Loss (₹)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Target (₹)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Strategy / Setup
                </label>
                <select
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {TRADING_STRATEGIES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Chart Timeframe
                </label>
                <select
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {TIMEFRAMES.map((tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Mindset & Indian Market Context */}
          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Trader Mindset & Indian Market Context
            </h3>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Mindset Before Entry
                </label>
                <select
                  value={mindsetBefore}
                  onChange={(e) => setMindsetBefore(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {MINDSET_BEFORE_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Execution Discipline
                </label>
                <select
                  value={mindsetDuring}
                  onChange={(e) => setMindsetDuring(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {MINDSET_DURING_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Mistake Tag
                </label>
                <select
                  value={mistakeTag}
                  onChange={(e) => setMistakeTag(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {MISTAKE_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Market Regime
                </label>
                <select
                  value={marketCondition}
                  onChange={(e) => setMarketCondition(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {MARKET_CONDITIONS.map((mc) => (
                    <option key={mc} value={mc}>
                      {mc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  NIFTY 50 Level
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={niftyLevel}
                  onChange={(e) => setNiftyLevel(e.target.value)}
                  placeholder="e.g. 24812"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  India VIX
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={indiaVix}
                  onChange={(e) => setIndiaVix(e.target.value)}
                  placeholder="e.g. 13.2"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Rule Adherence ({ruleScore}/5)
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRuleScore(n)}
                      className={`h-9 flex-1 rounded-lg border font-mono text-xs font-semibold transition-colors ${
                        ruleScore >= n
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Confidence Level ({confidenceScore}/5)
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setConfidenceScore(n)}
                      className={`h-9 flex-1 rounded-lg border font-mono text-xs font-semibold transition-colors ${
                        confidenceScore >= n
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Setup & Pre-Trade Thesis
                </label>
                <textarea
                  rows={2}
                  value={setupNotes}
                  onChange={(e) => setSetupNotes(e.target.value)}
                  placeholder="Why did you enter? Price action, OI shift, VWAP..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Post-Trade Reflection & Lesson
                </label>
                <textarea
                  rows={2}
                  value={lessonsLearned}
                  onChange={(e) => setLessonsLearned(e.target.value)}
                  placeholder="What went right or wrong? How did mindset affect execution?"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div>
              {editingTrade && onDelete && (
                <button
                  type="button"
                  disabled={deleting || saving}
                  onClick={async () => {
                    setDeleting(true);
                    setError('');
                    try {
                      await onDelete(editingTrade.id);
                      onClose();
                    } catch (err: unknown) {
                      setError(err instanceof Error ? err.message : 'Unable to delete trade.');
                    } finally {
                      setDeleting(false);
                    }
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{deleting ? 'Deleting...' : 'Delete Trade'}</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || deleting}
                className="min-h-[42px] rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingTrade ? 'Update Trade' : 'Save Trade Entry'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
