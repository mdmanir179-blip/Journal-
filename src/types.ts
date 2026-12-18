export interface TraderProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  broker: string;
  tradingCapital: number;
  riskPerTradePct: number;
  preferredSegments: string;
}

export interface TradeEntry {
  id: number;
  userId: number;
  tradeDate: string; // YYYY-MM-DD
  entryTime: string; // HH:MM
  exitTime: string; // HH:MM
  symbol: string;
  exchange: string;
  segment: string;
  direction: 'LONG' | 'SHORT' | string;
  strategy: string;
  timeframe: string;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number | null;
  targetPrice: number | null;
  charges: number;
  grossPnl: number;
  netPnl: number;
  mindsetBefore: string;
  mindsetDuring: string;
  mistakeTag: string;
  ruleScore: number;
  confidenceScore: number;
  marketCondition: string;
  niftyLevel: number | null;
  indiaVix: number | null;
  setupNotes: string;
  lessonsLearned: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MarketPulseLog {
  id: number;
  userId: number;
  logDate: string; // YYYY-MM-DD
  niftyClose: number;
  niftyChangePct: number;
  bankNiftyClose: number;
  bankNiftyChangePct: number;
  sensexClose: number | null;
  indiaVix: number;
  fiiNetCr: number;
  diiNetCr: number;
  niftyPcr: number;
  maxPain: number | null;
  giftNiftyCue: string;
  marketRegime: string;
  leadingSector: string;
  keySupport: string;
  keyResistance: string;
  macroNotes: string;
  createdAt?: string;
  updatedAt?: string;
}

export type AppView = 'dashboard' | 'journal' | 'market' | 'profile';

export type DateRangePreset = 'all' | '7d' | '30d' | 'month';

export interface JournalFilters {
  search: string;
  range: DateRangePreset;
  selectedDate: string; // YYYY-MM-DD or ''
  segment: string;
  mindset: string;
  direction: string;
}

export const INDIAN_EXCHANGES = ['NSE', 'BSE', 'NFO', 'BFO', 'MCX'] as const;

export const INDIAN_SEGMENTS = [
  'Index Options',
  'Stock Options',
  'Equity Intraday',
  'Equity Swing',
  'Index Futures',
  'Stock Futures',
  'Commodity',
] as const;

export const TRADING_STRATEGIES = [
  'ORB Breakout',
  'VWAP Pullback',
  'EMA Crossover',
  'Support/Resistance',
  'PCR / OI Divergence',
  'Gap Fill',
  'Price Action',
  'Momentum Scalp',
  'Earnings Swing',
] as const;

export const TIMEFRAMES = ['1m', '3m', '5m', '15m', '1H', '1D'] as const;

export const MINDSET_BEFORE_OPTIONS = [
  'Calm & Focused',
  'Confident',
  'FOMO',
  'Anxious',
  'Revenge',
  'Overconfident',
  'Bored',
] as const;

export const MINDSET_DURING_OPTIONS = [
  'Followed Plan',
  'Held Winner',
  'Moved Stop Loss',
  'Exited Early',
  'Averaged Loser',
  'Over-sized',
] as const;

export const MISTAKE_TAGS = [
  'None',
  'FOMO Entry',
  'Early Exit',
  'Wide Stop',
  'Revenge Trade',
  'Ignored VIX',
  'Overtrading',
] as const;

export const MARKET_CONDITIONS = [
  'Bullish Trend',
  'Bearish Trend',
  'Rangebound / Choppy',
  'High Volatility / Expiry',
  'Gap Up Fade',
  'Gap Down Recovery',
] as const;

export const INDIAN_BROKERS = [
  'Zerodha Kite',
  'Dhan',
  'Angel One',
  'Upstox',
  'Groww',
  'Fyers',
  'ICICI Direct',
  'Kotak Neo',
] as const;

export const INDIAN_SECTORS = [
  'Nifty Bank',
  'Nifty IT',
  'Nifty Auto',
  'Nifty Pharma',
  'Nifty Metal',
  'Nifty FMCG',
  'Nifty PSU Bank',
  'Nifty Energy',
  'Nifty Realty',
  'Midcap 100',
] as const;
