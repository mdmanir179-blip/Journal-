import React, { useEffect, useState } from 'react';
import { LogOut, Moon, Save, Sun } from 'lucide-react';
import { formatINR } from '../lib/formatters.ts';
import { INDIAN_BROKERS, type TraderProfile } from '../types.ts';
import { PWAInstallButton } from './PWAControls.tsx';

interface ProfileViewProps {
  profile: TraderProfile | null;
  darkMode: boolean;
  onToggleDark: () => void;
  onSaveProfile: (updates: {
    displayName: string;
    broker: string;
    tradingCapital: number;
    riskPerTradePct: number;
    preferredSegments: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  darkMode,
  onToggleDark,
  onSaveProfile,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? 'Trader');
  const [broker, setBroker] = useState(profile?.broker ?? 'Zerodha Kite');
  const [tradingCapital, setTradingCapital] = useState(String(profile?.tradingCapital ?? 500000));
  const [riskPerTradePct, setRiskPerTradePct] = useState(
    String(profile?.riskPerTradePct ?? 1.0),
  );
  const [preferredSegments, setPreferredSegments] = useState(
    profile?.preferredSegments ?? 'Index Options, Equity Intraday',
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setBroker(profile.broker);
    setTradingCapital(String(profile.tradingCapital));
    setRiskPerTradePct(String(profile.riskPerTradePct));
    setPreferredSegments(profile.preferredSegments);
  }, [profile]);

  const maxRiskAmount =
    (Math.max(1000, Number(tradingCapital) || 0) *
      Math.max(0.1, Number(riskPerTradePct) || 0)) /
    100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await onSaveProfile({
        displayName: displayName.trim() || 'Trader',
        broker,
        tradingCapital: Math.max(1000, Number(tradingCapital) || 500000),
        riskPerTradePct: Math.max(0.1, Math.min(25, Number(riskPerTradePct) || 1)),
        preferredSegments: preferredSegments.trim() || 'Index Options',
      });
      setSavedMsg('Trader settings saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Trader Account & Risk Rules
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Signed in as {profile?.email || 'Authenticated Trader'}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Trader Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Primary Indian Broker
              </label>
              <select
                value={broker}
                onChange={(e) => setBroker(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {INDIAN_BROKERS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Trading Capital (₹)
              </label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={tradingCapital}
                onChange={(e) => setTradingCapital(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Max Risk per Trade (%)
              </label>
              <input
                type="number"
                step="0.1"
                min={0.1}
                max={25}
                value={riskPerTradePct}
                onChange={(e) => setRiskPerTradePct(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Max risk per trade: {formatINR(maxRiskAmount)}
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Preferred Market Segments
            </label>
            <input
              type="text"
              value={preferredSegments}
              onChange={(e) => setPreferredSegments(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
            {savedMsg && (
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {savedMsg}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-4 lg:col-span-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Mobile & Computer App
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Install DalalDesk as a standalone application on your Android, iPhone, Windows, or Mac.
          </p>
          <div className="mt-4">
            <PWAInstallButton />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Appearance & Session
          </h3>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleDark}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
