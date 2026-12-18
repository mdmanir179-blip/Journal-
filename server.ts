import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { signSessionToken } from './src/lib/session.ts';
import {
  authenticateManualUser,
  createMarketLogForUser,
  createTradeForUser,
  deleteMarketLogForUser,
  deleteTradeForUser,
  EmailAlreadyExistsError,
  getOrCreateUser,
  listMarketLogsForUser,
  listTradesForUser,
  registerManualUser,
  seedSampleJournalForUser,
  updateMarketLogForUser,
  updateTradeForUser,
  updateUserProfile,
  type MarketLogInput,
  type TradeInput,
} from './src/db/users.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function str(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function num(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function optNum(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(num(val, fallback));
  return Math.max(min, Math.min(max, n));
}

function parseTradePayload(body: Record<string, unknown>): { data?: TradeInput; error?: string } {
  const tradeDate = str(body.tradeDate, 10);
  const entryTime = str(body.entryTime, 5);
  const exitTime = str(body.exitTime, 5);
  const symbol = str(body.symbol, 48).toUpperCase();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(tradeDate)) {
    return { error: 'Valid trade date (YYYY-MM-DD) is required.' };
  }
  if (!/^\d{2}:\d{2}$/.test(entryTime) || !/^\d{2}:\d{2}$/.test(exitTime)) {
    return { error: 'Valid entry and exit times (HH:MM) are required.' };
  }
  if (!symbol) {
    return { error: 'Trading symbol is required.' };
  }

  const direction = str(body.direction, 10).toUpperCase() === 'SHORT' ? 'SHORT' : 'LONG';
  const quantity = Math.max(1, Math.round(num(body.quantity, 1)));
  const entryPrice = Math.max(0, num(body.entryPrice, 0));
  const exitPrice = Math.max(0, num(body.exitPrice, 0));
  const charges = Math.max(0, num(body.charges, 0));

  const computedGross =
    direction === 'LONG'
      ? (exitPrice - entryPrice) * quantity
      : (entryPrice - exitPrice) * quantity;
  const grossPnl =
    body.grossPnl !== undefined && body.grossPnl !== '' && Number.isFinite(Number(body.grossPnl))
      ? num(body.grossPnl, computedGross)
      : Number(computedGross.toFixed(2));
  const netPnl =
    body.netPnl !== undefined && body.netPnl !== '' && Number.isFinite(Number(body.netPnl))
      ? num(body.netPnl, grossPnl - charges)
      : Number((grossPnl - charges).toFixed(2));

  return {
    data: {
      tradeDate,
      entryTime,
      exitTime,
      symbol,
      exchange: str(body.exchange, 16, 'NSE') || 'NSE',
      segment: str(body.segment, 40, 'Index Options') || 'Index Options',
      direction,
      strategy: str(body.strategy, 60, 'Price Action') || 'Price Action',
      timeframe: str(body.timeframe, 12, '5m') || '5m',
      quantity,
      entryPrice,
      exitPrice,
      stopLoss: optNum(body.stopLoss),
      targetPrice: optNum(body.targetPrice),
      charges,
      grossPnl,
      netPnl,
      mindsetBefore: str(body.mindsetBefore, 40, 'Calm & Focused') || 'Calm & Focused',
      mindsetDuring: str(body.mindsetDuring, 40, 'Followed Plan') || 'Followed Plan',
      mistakeTag: str(body.mistakeTag, 40, 'None') || 'None',
      ruleScore: clampInt(body.ruleScore, 1, 5, 4),
      confidenceScore: clampInt(body.confidenceScore, 1, 5, 4),
      marketCondition: str(body.marketCondition, 40, 'Bullish Trend') || 'Bullish Trend',
      niftyLevel: optNum(body.niftyLevel),
      indiaVix: optNum(body.indiaVix),
      setupNotes: str(body.setupNotes, 1500, ''),
      lessonsLearned: str(body.lessonsLearned, 1500, ''),
    },
  };
}

function parseMarketLogPayload(body: Record<string, unknown>): {
  data?: MarketLogInput;
  error?: string;
} {
  const logDate = str(body.logDate, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(logDate)) {
    return { error: 'Valid market date (YYYY-MM-DD) is required.' };
  }
  const niftyClose = num(body.niftyClose, 0);
  const bankNiftyClose = num(body.bankNiftyClose, 0);
  if (niftyClose <= 0 || bankNiftyClose <= 0) {
    return { error: 'NIFTY 50 and BANK NIFTY levels must be positive numbers.' };
  }

  return {
    data: {
      logDate,
      niftyClose,
      niftyChangePct: num(body.niftyChangePct, 0),
      bankNiftyClose,
      bankNiftyChangePct: num(body.bankNiftyChangePct, 0),
      sensexClose: optNum(body.sensexClose),
      indiaVix: Math.max(0, num(body.indiaVix, 13.5)),
      fiiNetCr: num(body.fiiNetCr, 0),
      diiNetCr: num(body.diiNetCr, 0),
      niftyPcr: Math.max(0, num(body.niftyPcr, 1.0)),
      maxPain: optNum(body.maxPain),
      giftNiftyCue: str(body.giftNiftyCue, 60, 'Flat') || 'Flat',
      marketRegime: str(body.marketRegime, 50, 'Bullish Trend') || 'Bullish Trend',
      leadingSector: str(body.leadingSector, 60, 'Nifty Bank') || 'Nifty Bank',
      keySupport: str(body.keySupport, 80, ''),
      keyResistance: str(body.keyResistance, 80, ''),
      macroNotes: str(body.macroNotes, 2000, ''),
    },
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env['PORT']) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/auth/signup', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const email = str(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
        return;
      }

      const user = await registerManualUser({
        email,
        password,
        displayName: str(body.displayName, 80),
        broker: str(body.broker, 60, 'Zerodha Kite'),
        tradingCapital: Math.max(1000, num(body.tradingCapital, 500000)),
      });
      const token = signSessionToken(user.uid, user.email);
      res.status(201).json({ token, user });
    } catch (error: unknown) {
      if (error instanceof EmailAlreadyExistsError) {
        res.status(409).json({ error: error.message });
        return;
      }
      const message = error instanceof Error ? error.message : 'Unable to create account.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const email = str(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      if (!email || !password) {
        res.status(400).json({ error: 'Please enter both email and password.' });
        return;
      }

      const user = await authenticateManualUser(email, password);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signSessionToken(user.uid, user.email);
      res.json({ token, user });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to sign in.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const name = typeof req.user!.name === 'string' ? req.user!.name : undefined;
      const user = await getOrCreateUser(uid, email, name);
      res.json({ user });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load profile';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email);

      const body = (req.body ?? {}) as Record<string, unknown>;
      const user = await updateUserProfile(uid, {
        ...(body.displayName !== undefined ? { displayName: str(body.displayName, 80, 'Trader') } : {}),
        ...(body.broker !== undefined ? { broker: str(body.broker, 60, 'Zerodha Kite') } : {}),
        ...(body.tradingCapital !== undefined
          ? { tradingCapital: Math.max(1000, num(body.tradingCapital, 500000)) }
          : {}),
        ...(body.riskPerTradePct !== undefined
          ? { riskPerTradePct: Math.max(0.1, Math.min(25, num(body.riskPerTradePct, 1.0))) }
          : {}),
        ...(body.preferredSegments !== undefined
          ? { preferredSegments: str(body.preferredSegments, 160, 'Index Options') }
          : {}),
      });
      res.json({ user });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/trades', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email);
      const rows = await listTradesForUser(uid);
      res.json({ trades: rows });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to fetch trades';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/trades', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);
      const parsed = parseTradePayload((req.body ?? {}) as Record<string, unknown>);
      if (parsed.error || !parsed.data) {
        res.status(400).json({ error: parsed.error ?? 'Invalid trade payload' });
        return;
      }
      const trade = await createTradeForUser(user.id, parsed.data);
      res.status(201).json({ trade });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create trade';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/trades/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const tradeId = Number(req.params.id);
      if (!Number.isInteger(tradeId) || tradeId <= 0) {
        res.status(400).json({ error: 'Invalid trade ID' });
        return;
      }
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);
      const parsed = parseTradePayload((req.body ?? {}) as Record<string, unknown>);
      if (parsed.error || !parsed.data) {
        res.status(400).json({ error: parsed.error ?? 'Invalid trade payload' });
        return;
      }
      const trade = await updateTradeForUser(user.id, tradeId, parsed.data);
      if (!trade) {
        res.status(404).json({ error: 'Trade entry not found' });
        return;
      }
      res.json({ trade });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update trade';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/trades/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const tradeId = Number(req.params.id);
      if (!Number.isInteger(tradeId) || tradeId <= 0) {
        res.status(400).json({ error: 'Invalid trade ID' });
        return;
      }
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);
      const deleted = await deleteTradeForUser(user.id, tradeId);
      if (!deleted) {
        res.status(404).json({ error: 'Trade entry not found' });
        return;
      }
      res.json({ ok: true, id: deleted.id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete trade';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/market-logs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await getOrCreateUser(uid, email);
      const logs = await listMarketLogsForUser(uid);
      res.json({ logs });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load market logs';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/market-logs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);
      const parsed = parseMarketLogPayload((req.body ?? {}) as Record<string, unknown>);
      if (parsed.error || !parsed.data) {
        res.status(400).json({ error: parsed.error ?? 'Invalid market log payload' });
        return;
      }
      const log = await createMarketLogForUser(user.id, parsed.data);
      res.status(201).json({ log });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save market log';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/market-logs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const logId = Number(req.params.id);
      if (!Number.isInteger(logId) || logId <= 0) {
        res.status(400).json({ error: 'Invalid market log ID' });
        return;
      }
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);
      const parsed = parseMarketLogPayload((req.body ?? {}) as Record<string, unknown>);
      if (parsed.error || !parsed.data) {
        res.status(400).json({ error: parsed.error ?? 'Invalid market log payload' });
        return;
      }
      const log = await updateMarketLogForUser(user.id, logId, parsed.data);
      if (!log) {
        res.status(404).json({ error: 'Market log not found' });
        return;
      }
      res.json({ log });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update market log';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/market-logs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const logId = Number(req.params.id);
      if (!Number.isInteger(logId) || logId <= 0) {
        res.status(400).json({ error: 'Invalid market log ID' });
        return;
      }
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);
      const deleted = await deleteMarketLogForUser(user.id, logId);
      if (!deleted) {
        res.status(404).json({ error: 'Market log not found' });
        return;
      }
      res.json({ ok: true, id: deleted.id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete market log';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/seed-sample', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const user = await getOrCreateUser(uid, email);
      const result = await seedSampleJournalForUser(user.id);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load sample journal';
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`DalalDesk server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
