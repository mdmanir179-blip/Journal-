import React, { useState } from 'react';
import { Edit3, Globe, Plus, Trash2 } from 'lucide-react';
import { getISTTodayDate } from '../lib/formatters.ts';
import {
  INDIAN_SECTORS,
  MARKET_CONDITIONS,
  type MarketPulseLog,
} from '../types.ts';

interface MarketPulseViewProps {
  logs: MarketPulseLog[];
  onSaveLog: (payload: Record<string, unknown>, logId?: number) => Promise<void>;
  onDeleteLog: (logId: number) => Promise<void>;
}

export const MarketPulseView: React.FC<MarketPulseViewProps> = ({
  logs,
  onSaveLog,
  onDeleteLog,
}) => {
  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [logDate, setLogDate] = useState(getISTTodayDate());
  const [niftyClose, setNiftyClose] = useState('24812.75');
  const [niftyChangePct, setNiftyChangePct] = useState('0.49');
  const [bankNiftyClose, setBankNiftyClose] = useState('52895.00');
  const [bankNiftyChangePct, setBankNiftyChangePct] = useState('0.92');
  const [sensexClose, setSensexClose] = useState('81688.40');
  const [indiaVix, setIndiaVix] = useState('12.40');
  const [fiiNetCr, setFiiNetCr] = useState('2150');
  const [diiNetCr, setDiiNetCr] = useState('740');
  const [niftyPcr, setNiftyPcr] = useState('1.24');
  const [maxPain, setMaxPain] = useState('24800');
  const [giftNiftyCue, setGiftNiftyCue] = useState('Gap Up +55 pts');
  const [marketRegime, setMarketRegime] = useState('Bullish Trend');
  const [leadingSector, setLeadingSector] = useState('Nifty Bank');
  const [keySupport, setKeySupport] = useState('24650 / 52400');
  const [keyResistance, setKeyResistance] = useState('24950 / 53200');
  const [macroNotes, setMacroNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadForEdit = (log: MarketPulseLog) => {
    setEditingId(log.id);
    setLogDate(log.logDate);
    setNiftyClose(String(log.niftyClose));
    setNiftyChangePct(String(log.niftyChangePct));
    setBankNiftyClose(String(log.bankNiftyClose));
    setBankNiftyChangePct(String(log.bankNiftyChangePct));
    setSensexClose(log.sensexClose !== null ? String(log.sensexClose) : '');
    setIndiaVix(String(log.indiaVix));
    setFiiNetCr(String(log.fiiNetCr));
    setDiiNetCr(String(log.diiNetCr));
    setNiftyPcr(String(log.niftyPcr));
    setMaxPain(log.maxPain !== null ? String(log.maxPain) : '');
    setGiftNiftyCue(log.giftNiftyCue);
    setMarketRegime(log.marketRegime);
    setLeadingSector(log.leadingSector);
    setKeySupport(log.keySupport);
    setKeyResistance(log.keyResistance);
    setMacroNotes(log.macroNotes);
  };

  const resetForm = () => {
    setEditingId(undefined);
    setLogDate(getISTTodayDate());
    setMacroNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSaveLog(
        {
          logDate,
          niftyClose: Number(niftyClose),
          niftyChangePct: Number(niftyChangePct),
          bankNiftyClose: Number(bankNiftyClose),
          bankNiftyChangePct: Number(bankNiftyChangePct),
          sensexClose: sensexClose ? Number(sensexClose) : null,
          indiaVix: Number(indiaVix),
          fiiNetCr: Number(fiiNetCr),
          diiNetCr: Number(diiNetCr),
          niftyPcr: Number(niftyPcr),
          maxPain: maxPain ? Number(maxPain) : null,
          giftNiftyCue,
          marketRegime,
          leadingSector,
          keySupport,
          keyResistance,
          macroNotes,
        },
        editingId,
      );
      resetForm();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save India Market Pulse log.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Update / Log India Market Pulse */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? `Update Market Pulse (${logDate})` : 'Log India Market Pulse'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Track NIFTY, BANK NIFTY, VIX, PCR, FII/DII flows, and RBI/macro cues.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              New Entry
            </button>
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Session Date
              </label>
              <input
                type="date"
                required
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Market Regime
              </label>
              <select
                value={marketRegime}
                onChange={(e) => setMarketRegime(e.target.value)}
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
                NIFTY 50 Close
              </label>
              <input
                type="number"
                step="0.05"
                required
                value={niftyClose}
                onChange={(e) => setNiftyClose(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                NIFTY Change %
              </label>
              <input
                type="number"
                step="0.01"
                value={niftyChangePct}
                onChange={(e) => setNiftyChangePct(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                BANK NIFTY Close
              </label>
              <input
                type="number"
                step="0.05"
                required
                value={bankNiftyClose}
                onChange={(e) => setBankNiftyClose(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                BANK NIFTY %
              </label>
              <input
                type="number"
                step="0.01"
                value={bankNiftyChangePct}
                onChange={(e) => setBankNiftyChangePct(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                SENSEX Close
              </label>
              <input
                type="number"
                step="0.05"
                value={sensexClose}
                onChange={(e) => setSensexClose(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                India VIX
              </label>
              <input
                type="number"
                step="0.01"
                value={indiaVix}
                onChange={(e) => setIndiaVix(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                FII Net (₹ Cr)
              </label>
              <input
                type="number"
                step="0.1"
                value={fiiNetCr}
                onChange={(e) => setFiiNetCr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                DII Net (₹ Cr)
              </label>
              <input
                type="number"
                step="0.1"
                value={diiNetCr}
                onChange={(e) => setDiiNetCr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                NIFTY PCR
              </label>
              <input
                type="number"
                step="0.01"
                value={niftyPcr}
                onChange={(e) => setNiftyPcr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                NIFTY Max Pain
              </label>
              <input
                type="number"
                step="50"
                value={maxPain}
                onChange={(e) => setMaxPain(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                GIFT Nifty Cue
              </label>
              <input
                type="text"
                value={giftNiftyCue}
                onChange={(e) => setGiftNiftyCue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Leading Sector
              </label>
              <select
                value={leadingSector}
                onChange={(e) => setLeadingSector(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {INDIAN_SECTORS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Key Support Levels
              </label>
              <input
                type="text"
                value={keySupport}
                onChange={(e) => setKeySupport(e.target.value)}
                placeholder="24650 / 52400"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Key Resistance Levels
              </label>
              <input
                type="text"
                value={keyResistance}
                onChange={(e) => setKeyResistance(e.target.value)}
                placeholder="24950 / 53200"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Expiry, RBI, Global & Sector Notes
            </label>
            <textarea
              rows={2}
              value={macroNotes}
              onChange={(e) => setMacroNotes(e.target.value)}
              placeholder="Weekly expiry OI shift, USD/INR move, Crude oil, RBI MPC or earnings impact..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : editingId ? 'Update Market Pulse' : 'Save Market Pulse'}
          </button>
        </form>
      </section>

      {/* Right: Saved Indian Market Sessions */}
      <section className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Indian Market Session Archive ({logs.length})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            NSE · BSE · FII/DII · Options Breadth
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <Globe className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              No Indian Market Pulse logs yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Save today&apos;s NIFTY, BANK NIFTY, VIX, and FII/DII readings on the left.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {log.logDate}
                      </span>
                      <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                        {log.marketRegime}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Leader: {log.leadingSector} · {log.giftNiftyCue}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => loadForEdit(log)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      aria-label={`Edit market log ${log.logDate}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLog(log.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      aria-label={`Delete market log ${log.logDate}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-4 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">NIFTY 50</p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {log.niftyClose.toLocaleString('en-IN')}{' '}
                      <span
                        className={`text-xs ${
                          log.niftyChangePct >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        ({log.niftyChangePct >= 0 ? '+' : ''}
                        {log.niftyChangePct}%)
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">BANK NIFTY</p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {log.bankNiftyClose.toLocaleString('en-IN')}{' '}
                      <span
                        className={`text-xs ${
                          log.bankNiftyChangePct >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        ({log.bankNiftyChangePct >= 0 ? '+' : ''}
                        {log.bankNiftyChangePct}%)
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">VIX · PCR</p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {log.indiaVix.toFixed(2)} · {log.niftyPcr.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">FII / DII (Cr)</p>
                    <p className="font-mono text-xs font-semibold tabular-nums">
                      <span
                        className={
                          log.fiiNetCr >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }
                      >
                        {log.fiiNetCr >= 0 ? '+' : ''}
                        {log.fiiNetCr}
                      </span>{' '}
                      /{' '}
                      <span
                        className={
                          log.diiNetCr >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }
                      >
                        {log.diiNetCr >= 0 ? '+' : ''}
                        {log.diiNetCr}
                      </span>
                    </p>
                  </div>
                </div>

                {(log.keySupport || log.keyResistance || log.macroNotes) && (
                  <div className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    {(log.keySupport || log.keyResistance) && (
                      <p className="font-mono">
                        S: {log.keySupport || '—'} · R: {log.keyResistance || '—'}
                        {log.maxPain ? ` · Max Pain ${log.maxPain}` : ''}
                      </p>
                    )}
                    {log.macroNotes && <p className="mt-1">{log.macroNotes}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
