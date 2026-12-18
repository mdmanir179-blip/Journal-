import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Globe,
  Moon,
  Plus,
  Settings,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { AuthView } from './components/AuthView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { JournalView } from './components/JournalView.tsx';
import { MarketPulseView } from './components/MarketPulseView.tsx';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { TradeModal } from './components/TradeModal.tsx';
import { auth, authFetch, logOut } from './lib/firebase.ts';
import type {
  AppView,
  JournalFilters,
  MarketPulseLog,
  TradeEntry,
  TraderProfile,
} from './types.ts';

const INITIAL_FILTERS: JournalFilters = {
  search: '',
  range: 'all',
  selectedDate: '',
  segment: '',
  mindset: '',
  direction: '',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [manualSignedIn, setManualSignedIn] = useState(false);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [trades, setTrades] = useState<TradeEntry[]>([]);
  const [marketLogs, setMarketLogs] = useState<MarketPulseLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const [view, setView] = useState<AppView>('dashboard');
  const [filters, setFilters] = useState<JournalFilters>(INITIAL_FILTERS);
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<TradeEntry | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dalaldesk_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('dalaldesk_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingData(true);
    setErrorBanner('');
    try {
      const [profRes, tradesRes, logsRes] = await Promise.all([
        authFetch('/api/profile'),
        authFetch('/api/trades'),
        authFetch('/api/market-logs'),
      ]);

      if (!profRes.ok || !tradesRes.ok || !logsRes.ok) {
        throw new Error('Could not load your trading workspace. Please try again.');
      }

      const profData = (await profRes.json()) as { user: TraderProfile };
      const tradesData = (await tradesRes.json()) as { trades: TradeEntry[] };
      const logsData = (await logsRes.json()) as { logs: MarketPulseLog[] };

      setProfile(profData.user);
      setTrades(tradesData.trades);
      setMarketLogs(logsData.logs);
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to sync trading data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void loadWorkspaceData();
      }
    });
    return () => unsub();
  }, [loadWorkspaceData]);

  const handleManualAuthSuccess = (user: TraderProfile) => {
    setProfile(user);
    setManualSignedIn(true);
    void loadWorkspaceData();
  };

  const handleSignOut = async () => {
    await logOut();
    setManualSignedIn(false);
    setFirebaseUser(null);
    setProfile(null);
    setTrades([]);
    setMarketLogs([]);
  };

  const handleSaveTrade = async (payload: Record<string, unknown>, tradeId?: number) => {
    const res = await authFetch(tradeId ? `/api/trades/${tradeId}` : '/api/trades', {
      method: tradeId ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { trade?: TradeEntry; error?: string };
    if (!res.ok || !data.trade) {
      throw new Error(data.error ?? 'Failed to save trade entry.');
    }
    const saved = data.trade;
    setTrades((prev) => {
      const next = tradeId ? prev.map((t) => (t.id === tradeId ? saved : t)) : [saved, ...prev];
      return next.sort((a, b) =>
        `${b.tradeDate} ${b.entryTime}`.localeCompare(`${a.tradeDate} ${a.entryTime}`),
      );
    });
  };

  const handleDeleteTrade = async (tradeId: number) => {
    const res = await authFetch(`/api/trades/${tradeId}`, { method: 'DELETE' });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      setErrorBanner(errData.error ?? 'Unable to delete trade.');
      return;
    }
    setTrades((prev) => {
      const next = prev.filter((t) => t.id !== tradeId);
      setFilters((curFilters) => {
        if (
          curFilters.selectedDate &&
          !next.some((t) => t.tradeDate === curFilters.selectedDate)
        ) {
          return { ...curFilters, selectedDate: '' };
        }
        return curFilters;
      });
      return next;
    });
    try {
      const syncRes = await authFetch('/api/trades');
      if (syncRes.ok) {
        const data = (await syncRes.json()) as { trades: TradeEntry[] };
        setTrades(data.trades);
      }
    } catch {
      // ignore background resync error; optimistic state already updated
    }
  };

  const handleSaveMarketLog = async (payload: Record<string, unknown>, logId?: number) => {
    const res = await authFetch(logId ? `/api/market-logs/${logId}` : '/api/market-logs', {
      method: logId ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { log?: MarketPulseLog; error?: string };
    if (!res.ok || !data.log) {
      throw new Error(data.error ?? 'Failed to save market pulse log.');
    }
    const saved = data.log;
    setMarketLogs((prev) => {
      const exists = prev.some((l) => l.id === saved.id);
      const next = exists ? prev.map((l) => (l.id === saved.id ? saved : l)) : [saved, ...prev];
      return next.sort((a, b) => b.logDate.localeCompare(a.logDate));
    });
  };

  const handleDeleteMarketLog = async (logId: number) => {
    const res = await authFetch(`/api/market-logs/${logId}`, { method: 'DELETE' });
    if (!res.ok) {
      setErrorBanner('Unable to delete market pulse log.');
      return;
    }
    setMarketLogs((prev) => prev.filter((l) => l.id !== logId));
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    broker: string;
    tradingCapital: number;
    riskPerTradePct: number;
    preferredSegments: string;
  }) => {
    const res = await authFetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    const data = (await res.json()) as { user?: TraderProfile; error?: string };
    if (!res.ok || !data.user) {
      setErrorBanner(data.error ?? 'Failed to update trader profile.');
      return;
    }
    setProfile(data.user);
  };

  const handleSeedSample = async () => {
    setSeeding(true);
    try {
      const res = await authFetch('/api/seed-sample', { method: 'POST' });
      if (!res.ok) {
        throw new Error('Could not load sample Indian trades.');
      }
      await loadWorkspaceData();
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load sample data.');
    } finally {
      setSeeding(false);
    }
  };

  const openNewTradeModal = () => {
    setEditingTrade(null);
    setTradeModalOpen(true);
  };

  const openEditTradeModal = (trade: TradeEntry) => {
    setEditingTrade(trade);
    setTradeModalOpen(true);
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-teal-700" />
      </div>
    );
  }

  if (!firebaseUser && !manualSignedIn) {
    return (
      <>
        <AuthView
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onAuthSuccess={handleManualAuthSuccess}
        />
        <OfflineIndicator />
      </>
    );
  }

  const navItems: { id: AppView; label: string; icon: typeof BarChart3 }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'journal', label: 'Journal', icon: BookOpen },
    { id: 'market', label: 'India Pulse', icon: Globe },
    { id: 'profile', label: 'Settings', icon: Settings },
  ];

  const pageTitles: Record<AppView, string> = {
    dashboard: 'Analytics Dashboard',
    journal: 'Trade Journal & Mindset',
    market: 'India Market Pulse',
    profile: 'Trader Settings',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-5 lg:flex dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2.5 px-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white">
                <TrendingUp className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight">DalalDesk</span>
            </div>

            <nav className="mt-7 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <PWAInstallButton />
            <div className="px-1">
              <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {profile?.displayName || firebaseUser?.displayName || 'Trader'}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {profile?.broker || 'NSE / BSE'}
              </p>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white lg:hidden shrink-0">
                <TrendingUp className="h-4 w-4" />
              </div>
              <h1 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                {pageTitles[view]}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:block lg:hidden">
                <PWAInstallButton compact />
              </div>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={openNewTradeModal}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log Trade</span>
              </button>
            </div>
          </header>

          {/* Content Container */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:pb-10">
            {errorBanner && (
              <div
                role="alert"
                className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300"
              >
                <span>{errorBanner}</span>
                <button
                  type="button"
                  onClick={() => setErrorBanner('')}
                  className="font-semibold underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {loadingData && trades.length === 0 ? (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : (
              <>
                {view === 'dashboard' && (
                  <DashboardView
                    trades={trades}
                    marketLogs={marketLogs}
                    profile={profile}
                    filters={filters}
                    onChangeFilters={setFilters}
                    onAddTrade={openNewTradeModal}
                    onEditTrade={openEditTradeModal}
                    onDeleteTrade={handleDeleteTrade}
                    onSeedSample={handleSeedSample}
                    seeding={seeding}
                  />
                )}

                {view === 'journal' && (
                  <JournalView
                    trades={trades}
                    filters={filters}
                    onChangeFilters={setFilters}
                    onAddTrade={openNewTradeModal}
                    onEditTrade={openEditTradeModal}
                    onDeleteTrade={handleDeleteTrade}
                    onSeedSample={handleSeedSample}
                    seeding={seeding}
                  />
                )}

                {view === 'market' && (
                  <MarketPulseView
                    logs={marketLogs}
                    onSaveLog={handleSaveMarketLog}
                    onDeleteLog={handleDeleteMarketLog}
                  />
                )}

                {view === 'profile' && (
                  <ProfileView
                    profile={profile}
                    darkMode={darkMode}
                    onToggleDark={() => setDarkMode((d) => !d)}
                    onSaveProfile={handleSaveProfile}
                    onSignOut={handleSignOut}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (52px + safe area) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-5 items-center border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <button
          type="button"
          onClick={() => setView('dashboard')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 ${
            view === 'dashboard'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BarChart3 className="h-5 w-5" />
          <span className="text-[10px] font-medium">Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => setView('journal')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 ${
            view === 'journal'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BookOpen className="h-5 w-5" />
          <span className="text-[10px] font-medium">Journal</span>
        </button>

        <button
          type="button"
          onClick={openNewTradeModal}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-teal-700 dark:text-teal-400"
          aria-label="Add Trade"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-white">
            <Plus className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setView('market')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 ${
            view === 'market'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Globe className="h-5 w-5" />
          <span className="text-[10px] font-medium">Pulse</span>
        </button>

        <button
          type="button"
          onClick={() => setView('profile')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 ${
            view === 'profile'
              ? 'text-teal-700 dark:text-teal-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Settings className="h-5 w-5" />
          <span className="text-[10px] font-medium">Profile</span>
        </button>
      </nav>

      <TradeModal
        open={tradeModalOpen}
        editingTrade={editingTrade}
        onClose={() => {
          setTradeModalOpen(false);
          setEditingTrade(null);
        }}
        onSave={handleSaveTrade}
        onDelete={handleDeleteTrade}
      />

      <OfflineIndicator />
    </div>
  );
}
