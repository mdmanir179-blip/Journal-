import crypto from 'crypto';
import { and, desc, eq } from 'drizzle-orm';
import { hashPassword, verifyPassword } from '../lib/session.ts';
import { db } from './index.ts';
import { marketLogs, trades, users } from './schema.ts';

const safeUserColumns = {
  id: users.id,
  uid: users.uid,
  email: users.email,
  displayName: users.displayName,
  broker: users.broker,
  tradingCapital: users.tradingCapital,
  riskPerTradePct: users.riskPerTradePct,
  preferredSegments: users.preferredSegments,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

export class EmailAlreadyExistsError extends Error {
  constructor() {
    super('An account with this email already exists. Please sign in.');
    this.name = 'EmailAlreadyExistsError';
  }
}

export interface UserProfileUpdate {
  displayName?: string;
  broker?: string;
  tradingCapital?: number;
  riskPerTradePct?: number;
  preferredSegments?: string;
}

export interface TradeInput {
  tradeDate: string;
  entryTime: string;
  exitTime: string;
  symbol: string;
  exchange: string;
  segment: string;
  direction: string;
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
}

export interface MarketLogInput {
  logDate: string;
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
}

export async function registerManualUser(params: {
  email: string;
  password: string;
  displayName?: string;
  broker?: string;
  tradingCapital?: number;
}) {
  const normalizedEmail = params.email.trim().toLowerCase();
  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      throw new EmailAlreadyExistsError();
    }

    const uid = `local_${crypto.randomUUID()}`;
    const passwordHash = hashPassword(params.password);
    const displayName =
      params.displayName && params.displayName.trim()
        ? params.displayName.trim().slice(0, 80)
        : normalizedEmail.split('@')[0] || 'Trader';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        passwordHash,
        displayName,
        broker: params.broker?.trim().slice(0, 60) || 'Zerodha Kite',
        tradingCapital: Math.max(1000, params.tradingCapital ?? 500000),
      })
      .returning(safeUserColumns);

    return inserted[0];
  } catch (error) {
    if (error instanceof EmailAlreadyExistsError) {
      throw error;
    }
    console.error('Database manual signup failed:', error);
    throw new Error('Unable to create trader account right now.', { cause: error });
  }
}

export async function authenticateManualUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  try {
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        passwordHash: users.passwordHash,
        displayName: users.displayName,
        broker: users.broker,
        tradingCapital: users.tradingCapital,
        riskPerTradePct: users.riskPerTradePct,
        preferredSegments: users.preferredSegments,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (rows.length === 0 || !rows[0].passwordHash) {
      return null;
    }

    const valid = verifyPassword(password, rows[0].passwordHash);
    if (!valid) {
      return null;
    }

    const { passwordHash: _ignored, ...safeUser } = rows[0];
    return safeUser;
  } catch (error) {
    console.error('Database manual login failed:', error);
    throw new Error('Unable to verify login credentials right now.', { cause: error });
  }
}

export async function getOrCreateUser(uid: string, email: string, fallbackName?: string) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db
      .select(safeUserColumns)
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      if (existing[0].email !== normalizedEmail && normalizedEmail) {
        const updated = await db
          .update(users)
          .set({ email: normalizedEmail, updatedAt: new Date() })
          .where(eq(users.id, existing[0].id))
          .returning(safeUserColumns);
        return updated[0];
      }
      return existing[0];
    }

    const displayName =
      fallbackName && fallbackName.trim()
        ? fallbackName.trim().slice(0, 80)
        : normalizedEmail.split('@')[0] || 'Trader';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: normalizedEmail, updatedAt: new Date() },
      })
      .returning(safeUserColumns);

    return inserted[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to load trader profile right now.', { cause: error });
  }
}

export async function updateUserProfile(uid: string, updates: UserProfileUpdate) {
  try {
    const user = await getOrCreateUser(uid, '');
    const result = await db
      .update(users)
      .set({
        ...(updates.displayName !== undefined ? { displayName: updates.displayName } : {}),
        ...(updates.broker !== undefined ? { broker: updates.broker } : {}),
        ...(updates.tradingCapital !== undefined ? { tradingCapital: updates.tradingCapital } : {}),
        ...(updates.riskPerTradePct !== undefined ? { riskPerTradePct: updates.riskPerTradePct } : {}),
        ...(updates.preferredSegments !== undefined ? { preferredSegments: updates.preferredSegments } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning(safeUserColumns);
    return result[0];
  } catch (error) {
    console.error('Database profile update failed:', error);
    throw new Error('Unable to update trader profile right now.', { cause: error });
  }
}

export async function listTradesForUser(uid: string) {
  try {
    return await db
      .select({
        id: trades.id,
        userId: trades.userId,
        tradeDate: trades.tradeDate,
        entryTime: trades.entryTime,
        exitTime: trades.exitTime,
        symbol: trades.symbol,
        exchange: trades.exchange,
        segment: trades.segment,
        direction: trades.direction,
        strategy: trades.strategy,
        timeframe: trades.timeframe,
        quantity: trades.quantity,
        entryPrice: trades.entryPrice,
        exitPrice: trades.exitPrice,
        stopLoss: trades.stopLoss,
        targetPrice: trades.targetPrice,
        charges: trades.charges,
        grossPnl: trades.grossPnl,
        netPnl: trades.netPnl,
        mindsetBefore: trades.mindsetBefore,
        mindsetDuring: trades.mindsetDuring,
        mistakeTag: trades.mistakeTag,
        ruleScore: trades.ruleScore,
        confidenceScore: trades.confidenceScore,
        marketCondition: trades.marketCondition,
        niftyLevel: trades.niftyLevel,
        indiaVix: trades.indiaVix,
        setupNotes: trades.setupNotes,
        lessonsLearned: trades.lessonsLearned,
        createdAt: trades.createdAt,
        updatedAt: trades.updatedAt,
      })
      .from(trades)
      .innerJoin(users, eq(trades.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(trades.tradeDate), desc(trades.entryTime), desc(trades.id));
  } catch (error) {
    console.error('Database listTradesForUser failed:', error);
    throw new Error('Unable to load journal trades right now.', { cause: error });
  }
}

export async function createTradeForUser(userId: number, input: TradeInput) {
  try {
    const result = await db
      .insert(trades)
      .values({
        userId,
        ...input,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database createTradeForUser failed:', error);
    throw new Error('Unable to save trade entry right now.', { cause: error });
  }
}

export async function updateTradeForUser(userId: number, tradeId: number, input: TradeInput) {
  try {
    const result = await db
      .update(trades)
      .set({
        ...input,
        updatedAt: new Date(),
      })
      .where(and(eq(trades.id, tradeId), eq(trades.userId, userId)))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    console.error('Database updateTradeForUser failed:', error);
    throw new Error('Unable to update trade entry right now.', { cause: error });
  }
}

export async function deleteTradeForUser(userId: number, tradeId: number) {
  try {
    const result = await db
      .delete(trades)
      .where(and(eq(trades.id, tradeId), eq(trades.userId, userId)))
      .returning({ id: trades.id });
    return result[0] ?? null;
  } catch (error) {
    console.error('Database deleteTradeForUser failed:', error);
    throw new Error('Unable to delete trade entry right now.', { cause: error });
  }
}

export async function listMarketLogsForUser(uid: string) {
  try {
    return await db
      .select({
        id: marketLogs.id,
        userId: marketLogs.userId,
        logDate: marketLogs.logDate,
        niftyClose: marketLogs.niftyClose,
        niftyChangePct: marketLogs.niftyChangePct,
        bankNiftyClose: marketLogs.bankNiftyClose,
        bankNiftyChangePct: marketLogs.bankNiftyChangePct,
        sensexClose: marketLogs.sensexClose,
        indiaVix: marketLogs.indiaVix,
        fiiNetCr: marketLogs.fiiNetCr,
        diiNetCr: marketLogs.diiNetCr,
        niftyPcr: marketLogs.niftyPcr,
        maxPain: marketLogs.maxPain,
        giftNiftyCue: marketLogs.giftNiftyCue,
        marketRegime: marketLogs.marketRegime,
        leadingSector: marketLogs.leadingSector,
        keySupport: marketLogs.keySupport,
        keyResistance: marketLogs.keyResistance,
        macroNotes: marketLogs.macroNotes,
        createdAt: marketLogs.createdAt,
        updatedAt: marketLogs.updatedAt,
      })
      .from(marketLogs)
      .innerJoin(users, eq(marketLogs.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(marketLogs.logDate), desc(marketLogs.id));
  } catch (error) {
    console.error('Database listMarketLogsForUser failed:', error);
    throw new Error('Unable to load Indian market pulse logs right now.', { cause: error });
  }
}

export async function createMarketLogForUser(userId: number, input: MarketLogInput) {
  try {
    const existing = await db
      .select({ id: marketLogs.id })
      .from(marketLogs)
      .where(and(eq(marketLogs.userId, userId), eq(marketLogs.logDate, input.logDate)))
      .limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(marketLogs)
        .set({
          ...input,
          updatedAt: new Date(),
        })
        .where(and(eq(marketLogs.id, existing[0].id), eq(marketLogs.userId, userId)))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(marketLogs)
      .values({
        userId,
        ...input,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database createMarketLogForUser failed:', error);
    throw new Error('Unable to save market pulse log right now.', { cause: error });
  }
}

export async function updateMarketLogForUser(
  userId: number,
  logId: number,
  input: MarketLogInput,
) {
  try {
    const updated = await db
      .update(marketLogs)
      .set({
        ...input,
        updatedAt: new Date(),
      })
      .where(and(eq(marketLogs.id, logId), eq(marketLogs.userId, userId)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database updateMarketLogForUser failed:', error);
    throw new Error('Unable to update market pulse log right now.', { cause: error });
  }
}

export async function deleteMarketLogForUser(userId: number, logId: number) {
  try {
    const result = await db
      .delete(marketLogs)
      .where(and(eq(marketLogs.id, logId), eq(marketLogs.userId, userId)))
      .returning({ id: marketLogs.id });
    return result[0] ?? null;
  } catch (error) {
    console.error('Database deleteMarketLogForUser failed:', error);
    throw new Error('Unable to delete market pulse log right now.', { cause: error });
  }
}

export async function seedSampleJournalForUser(userId: number) {
  try {
    const existing = await db
      .select({ id: trades.id })
      .from(trades)
      .where(eq(trades.userId, userId))
      .limit(1);

    if (existing.length > 0) {
      return { seeded: false };
    }

    const sampleTrades: TradeInput[] = [
      {
        tradeDate: '2026-12-10',
        entryTime: '09:24',
        exitTime: '10:18',
        symbol: 'NIFTY 24600 CE',
        exchange: 'NFO',
        segment: 'Index Options',
        direction: 'LONG',
        strategy: 'ORB Breakout',
        timeframe: '5m',
        quantity: 150,
        entryPrice: 124.5,
        exitPrice: 178.0,
        stopLoss: 98.0,
        targetPrice: 185.0,
        charges: 142,
        grossPnl: 8025,
        netPnl: 7883,
        mindsetBefore: 'Calm & Focused',
        mindsetDuring: 'Followed Plan',
        mistakeTag: 'None',
        ruleScore: 5,
        confidenceScore: 4,
        marketCondition: 'Bullish Trend',
        niftyLevel: 24610,
        indiaVix: 13.4,
        setupNotes: '15m opening range breakout above VWAP with Bank Nifty strength.',
        lessonsLearned: 'Trailed stop below 5m swing low and avoided premature exit.',
      },
      {
        tradeDate: '2026-12-11',
        entryTime: '11:05',
        exitTime: '11:42',
        symbol: 'BANKNIFTY 52400 PE',
        exchange: 'NFO',
        segment: 'Index Options',
        direction: 'LONG',
        strategy: 'VWAP Pullback',
        timeframe: '5m',
        quantity: 60,
        entryPrice: 285.0,
        exitPrice: 232.0,
        stopLoss: 235.0,
        targetPrice: 375.0,
        charges: 118,
        grossPnl: -3180,
        netPnl: -3298,
        mindsetBefore: 'FOMO',
        mindsetDuring: 'Exited Early',
        mistakeTag: 'FOMO Entry',
        ruleScore: 2,
        confidenceScore: 3,
        marketCondition: 'Rangebound / Choppy',
        niftyLevel: 24540,
        indiaVix: 14.2,
        setupNotes: 'Chased candle before 5m close during weekly expiry chop.',
        lessonsLearned: 'Wait for candle close below VWAP on expiry mornings.',
      },
      {
        tradeDate: '2026-12-12',
        entryTime: '09:42',
        exitTime: '13:15',
        symbol: 'TATAMOTORS',
        exchange: 'NSE',
        segment: 'Equity Intraday',
        direction: 'LONG',
        strategy: 'Support/Resistance',
        timeframe: '15m',
        quantity: 200,
        entryPrice: 812.0,
        exitPrice: 834.5,
        stopLoss: 801.0,
        targetPrice: 836.0,
        charges: 215,
        grossPnl: 4500,
        netPnl: 4285,
        mindsetBefore: 'Calm & Focused',
        mindsetDuring: 'Held Winner',
        mistakeTag: 'None',
        ruleScore: 5,
        confidenceScore: 5,
        marketCondition: 'Bullish Trend',
        niftyLevel: 24685,
        indiaVix: 12.9,
        setupNotes: 'Auto sector leader bouncing cleanly off previous day high.',
        lessonsLearned: 'Patience in strong sector leaders pays cleanly.',
      },
      {
        tradeDate: '2026-12-15',
        entryTime: '14:12',
        exitTime: '14:58',
        symbol: 'RELIANCE',
        exchange: 'NSE',
        segment: 'Equity Swing',
        direction: 'LONG',
        strategy: 'EMA Crossover',
        timeframe: '1H',
        quantity: 50,
        entryPrice: 1274.0,
        exitPrice: 1318.0,
        stopLoss: 1248.0,
        targetPrice: 1325.0,
        charges: 185,
        grossPnl: 2200,
        netPnl: 2015,
        mindsetBefore: 'Confident',
        mindsetDuring: 'Followed Plan',
        mistakeTag: 'None',
        ruleScore: 5,
        confidenceScore: 4,
        marketCondition: 'Bullish Trend',
        niftyLevel: 24750,
        indiaVix: 12.6,
        setupNotes: '20 EMA reclaim on hourly chart backed by FII cash buying.',
        lessonsLearned: 'Late-session confirmation holds overnight smoothly.',
      },
      {
        tradeDate: '2026-12-16',
        entryTime: '13:18',
        exitTime: '13:52',
        symbol: 'SENSEX 81200 CE',
        exchange: 'BFO',
        segment: 'Index Options',
        direction: 'LONG',
        strategy: 'Momentum Scalp',
        timeframe: '3m',
        quantity: 40,
        entryPrice: 240.0,
        exitPrice: 196.0,
        stopLoss: 200.0,
        targetPrice: 310.0,
        charges: 96,
        grossPnl: -1760,
        netPnl: -1856,
        mindsetBefore: 'Overconfident',
        mindsetDuring: 'Over-sized',
        mistakeTag: 'Overtrading',
        ruleScore: 2,
        confidenceScore: 2,
        marketCondition: 'Rangebound / Choppy',
        niftyLevel: 24690,
        indiaVix: 14.8,
        setupNotes: 'Forced afternoon scalp without clean OI shift.',
        lessonsLearned: 'Skip 12:30–14:00 low-volume chop unless PCR spikes.',
      },
      {
        tradeDate: '2026-12-17',
        entryTime: '09:30',
        exitTime: '10:45',
        symbol: 'HDFCBANK',
        exchange: 'NSE',
        segment: 'Equity Intraday',
        direction: 'LONG',
        strategy: 'Gap Fill',
        timeframe: '5m',
        quantity: 120,
        entryPrice: 1748.0,
        exitPrice: 1789.0,
        stopLoss: 1732.0,
        targetPrice: 1790.0,
        charges: 248,
        grossPnl: 4920,
        netPnl: 4672,
        mindsetBefore: 'Calm & Focused',
        mindsetDuring: 'Followed Plan',
        mistakeTag: 'None',
        ruleScore: 5,
        confidenceScore: 5,
        marketCondition: 'Bullish Trend',
        niftyLevel: 24812,
        indiaVix: 12.4,
        setupNotes: 'Strong Bank Nifty breadth + positive GIFT Nifty opening.',
        lessonsLearned: 'Morning 09:15–10:30 window remains highest expectancy.',
      },
    ];

    const sampleMarketLogs: MarketLogInput[] = [
      {
        logDate: '2026-12-15',
        niftyClose: 24752.4,
        niftyChangePct: 0.62,
        bankNiftyClose: 52640.8,
        bankNiftyChangePct: 0.85,
        sensexClose: 81490.2,
        indiaVix: 12.6,
        fiiNetCr: 1842.5,
        diiNetCr: 915.3,
        niftyPcr: 1.18,
        maxPain: 24700,
        giftNiftyCue: 'Gap Up +65 pts',
        marketRegime: 'Bullish Trend',
        leadingSector: 'Nifty Bank',
        keySupport: '24620 / 52300',
        keyResistance: '24850 / 52900',
        macroNotes: 'Steady FII cash inflows ahead of weekly expiry; IT and Private Banks led breadth.',
      },
      {
        logDate: '2026-12-16',
        niftyClose: 24691.1,
        niftyChangePct: -0.25,
        bankNiftyClose: 52410.5,
        bankNiftyChangePct: -0.44,
        sensexClose: 81215.6,
        indiaVix: 14.8,
        fiiNetCr: -620.4,
        diiNetCr: 1120.8,
        niftyPcr: 0.89,
        maxPain: 24700,
        giftNiftyCue: 'Flat',
        marketRegime: 'Rangebound / Choppy',
        leadingSector: 'Nifty Pharma',
        keySupport: '24600 / 52150',
        keyResistance: '24780 / 52700',
        macroNotes: 'Midday profit booking around 24780; VIX ticked higher ahead of US Fed commentary.',
      },
      {
        logDate: '2026-12-17',
        niftyClose: 24812.75,
        niftyChangePct: 0.49,
        bankNiftyClose: 52895.0,
        bankNiftyChangePct: 0.92,
        sensexClose: 81688.4,
        indiaVix: 12.4,
        fiiNetCr: 2150.2,
        diiNetCr: 740.6,
        niftyPcr: 1.24,
        maxPain: 24800,
        giftNiftyCue: 'Gap Up +80 pts',
        marketRegime: 'Bullish Trend',
        leadingSector: 'Nifty Auto & Private Banks',
        keySupport: '24700 / 52500',
        keyResistance: '24950 / 53200',
        macroNotes: 'Broad participation across Nifty 50; call writers shifted up to 25000 CE.',
      },
    ];

    await db.insert(trades).values(
      sampleTrades.map((t) => ({
        userId,
        ...t,
      })),
    );

    await db.insert(marketLogs).values(
      sampleMarketLogs.map((m) => ({
        userId,
        ...m,
      })),
    );

    return { seeded: true };
  } catch (error) {
    console.error('Database seedSampleJournalForUser failed:', error);
    throw new Error('Unable to load sample journal data right now.', { cause: error });
  }
}
