import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  passwordHash: text('password_hash'),
  displayName: text('display_name').notNull().default('Trader'),
  broker: text('broker').notNull().default('Zerodha Kite'),
  tradingCapital: doublePrecision('trading_capital').notNull().default(500000),
  riskPerTradePct: doublePrecision('risk_per_trade_pct').notNull().default(1.0),
  preferredSegments: text('preferred_segments').notNull().default('Index Options, Equity Intraday'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const trades = pgTable('trades', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  tradeDate: text('trade_date').notNull(), // YYYY-MM-DD (IST)
  entryTime: text('entry_time').notNull(), // HH:MM (IST)
  exitTime: text('exit_time').notNull(), // HH:MM (IST)
  symbol: text('symbol').notNull(),
  exchange: text('exchange').notNull().default('NSE'),
  segment: text('segment').notNull().default('Index Options'),
  direction: text('direction').notNull().default('LONG'), // LONG | SHORT
  strategy: text('strategy').notNull().default('Price Action'),
  timeframe: text('timeframe').notNull().default('5m'),
  quantity: integer('quantity').notNull().default(1),
  entryPrice: doublePrecision('entry_price').notNull(),
  exitPrice: doublePrecision('exit_price').notNull(),
  stopLoss: doublePrecision('stop_loss'),
  targetPrice: doublePrecision('target_price'),
  charges: doublePrecision('charges').notNull().default(0),
  grossPnl: doublePrecision('gross_pnl').notNull().default(0),
  netPnl: doublePrecision('net_pnl').notNull().default(0),
  mindsetBefore: text('mindset_before').notNull().default('Calm & Focused'),
  mindsetDuring: text('mindset_during').notNull().default('Followed Plan'),
  mistakeTag: text('mistake_tag').notNull().default('None'),
  ruleScore: integer('rule_score').notNull().default(4), // 1 to 5
  confidenceScore: integer('confidence_score').notNull().default(4), // 1 to 5
  marketCondition: text('market_condition').notNull().default('Trending'),
  niftyLevel: doublePrecision('nifty_level'),
  indiaVix: doublePrecision('india_vix'),
  setupNotes: text('setup_notes').notNull().default(''),
  lessonsLearned: text('lessons_learned').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const marketLogs = pgTable('market_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  logDate: text('log_date').notNull(), // YYYY-MM-DD
  niftyClose: doublePrecision('nifty_close').notNull(),
  niftyChangePct: doublePrecision('nifty_change_pct').notNull().default(0),
  bankNiftyClose: doublePrecision('bank_nifty_close').notNull(),
  bankNiftyChangePct: doublePrecision('bank_nifty_change_pct').notNull().default(0),
  sensexClose: doublePrecision('sensex_close'),
  indiaVix: doublePrecision('india_vix').notNull().default(13.5),
  fiiNetCr: doublePrecision('fii_net_cr').notNull().default(0),
  diiNetCr: doublePrecision('dii_net_cr').notNull().default(0),
  niftyPcr: doublePrecision('nifty_pcr').notNull().default(1.0),
  maxPain: doublePrecision('max_pain'),
  giftNiftyCue: text('gift_nifty_cue').notNull().default('Flat'),
  marketRegime: text('market_regime').notNull().default('Bullish Trend'),
  leadingSector: text('leading_sector').notNull().default('Nifty Bank'),
  keySupport: text('key_support').notNull().default(''),
  keyResistance: text('key_resistance').notNull().default(''),
  macroNotes: text('macro_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  trades: many(trades),
  marketLogs: many(marketLogs),
}));

export const tradesRelations = relations(trades, ({ one }) => ({
  user: one(users, {
    fields: [trades.userId],
    references: [users.id],
  }),
}));

export const marketLogsRelations = relations(marketLogs, ({ one }) => ({
  user: one(users, {
    fields: [marketLogs.userId],
    references: [users.id],
  }),
}));
