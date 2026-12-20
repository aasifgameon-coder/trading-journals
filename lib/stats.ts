export type TradeRow = {
  trade_date: string; // YYYY-MM-DD
  net_pnl: number;
  r_multiple: number | null;
  direction?: string;
  entry_price?: number | null;
  stop_loss?: number | null;
  take_profit?: number | null;
};

export type DayRow = { date: string; pnl: number; count: number };

export type Stats = {
  total: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number | null; // percent
  netPnl: number;
  grossProfit: number;
  grossLoss: number; // positive number
  profitFactor: number | null; // null when it cannot be calculated
  avgWin: number | null;
  avgLoss: number | null; // positive number
  expectancy: number | null;
  avgR: number | null;
  rCount: number;
  avgPlannedRR: number | null; // average planned reward per 1 unit of risk
  plannedCount: number;
  bestDay: DayRow | null;
  worstDay: DayRow | null;
  bestTrade: number | null;
  worstTrade: number | null;
  maxDrawdown: number; // positive number
  longestWinStreak: number;
  longestLossStreak: number;
  equity: number[]; // cumulative net P&L after each trade
};

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// Planned reward-to-risk from entry, stop loss and take profit.
// Returns 3 for a 1:3 plan. Returns null when a value is missing or on the wrong side.
export function plannedRR(
  direction: string | undefined,
  entry: number | null | undefined,
  stop: number | null | undefined,
  target: number | null | undefined
): number | null {
  if (entry === null || entry === undefined || stop === null || stop === undefined || target === null || target === undefined) return null;
  const e = Number(entry);
  const s = Number(stop);
  const t = Number(target);
  if (!Number.isFinite(e) || !Number.isFinite(s) || !Number.isFinite(t)) return null;
  const short = direction === "short";
  const risk = short ? s - e : e - s;
  const reward = short ? e - t : t - e;
  if (risk <= 0 || reward <= 0) return null;
  return round2(reward / risk);
}

export function formatRR(rr: number | null): string {
  return rr === null ? "-" : "1:" + String(round2(rr));
}

// Trades must be sorted oldest first before calling.
export function dailyPnl(trades: TradeRow[]): DayRow[] {
  const map = new Map<string, DayRow>();
  for (const t of trades) {
    const row = map.get(t.trade_date) ?? { date: t.trade_date, pnl: 0, count: 0 };
    row.pnl += Number(t.net_pnl);
    row.count += 1;
    map.set(t.trade_date, row);
  }
  return Array.from(map.values())
    .map((d) => ({ ...d, pnl: round2(d.pnl) }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function computeStats(trades: TradeRow[]): Stats {
  let wins = 0;
  let losses = 0;
  let breakeven = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let rSum = 0;
  let rCount = 0;
  let plannedSum = 0;
  let plannedCount = 0;
  let bestTrade: number | null = null;
  let worstTrade: number | null = null;
  let eq = 0;
  let peak = 0;
  let maxDd = 0;
  let winStreak = 0;
  let lossStreak = 0;
  let longestWin = 0;
  let longestLoss = 0;
  const equity: number[] = [];

  for (const t of trades) {
    const p = Number(t.net_pnl);
    if (p > 0) {
      wins += 1;
      grossProfit += p;
      winStreak += 1;
      lossStreak = 0;
    } else if (p < 0) {
      losses += 1;
      grossLoss += -p;
      lossStreak += 1;
      winStreak = 0;
    } else {
      breakeven += 1;
      winStreak = 0;
      lossStreak = 0;
    }
    longestWin = Math.max(longestWin, winStreak);
    longestLoss = Math.max(longestLoss, lossStreak);

    if (t.r_multiple !== null && t.r_multiple !== undefined && Number.isFinite(Number(t.r_multiple))) {
      rSum += Number(t.r_multiple);
      rCount += 1;
    }
    const planned = plannedRR(t.direction, t.entry_price, t.stop_loss, t.take_profit);
    if (planned !== null) {
      plannedSum += planned;
      plannedCount += 1;
    }
    bestTrade = bestTrade === null ? p : Math.max(bestTrade, p);
    worstTrade = worstTrade === null ? p : Math.min(worstTrade, p);

    eq += p;
    peak = Math.max(peak, eq);
    maxDd = Math.max(maxDd, peak - eq);
    equity.push(round2(eq));
  }

  const total = trades.length;
  const netPnl = round2(grossProfit - grossLoss);
  const days = dailyPnl(trades);
  let bestDay: DayRow | null = null;
  let worstDay: DayRow | null = null;
  for (const d of days) {
    if (bestDay === null || d.pnl > bestDay.pnl) bestDay = d;
    if (worstDay === null || d.pnl < worstDay.pnl) worstDay = d;
  }

  return {
    total,
    wins,
    losses,
    breakeven,
    winRate: total > 0 ? round2((wins / total) * 100) : null,
    netPnl,
    grossProfit: round2(grossProfit),
    grossLoss: round2(grossLoss),
    profitFactor: grossLoss > 0 ? round2(grossProfit / grossLoss) : null,
    avgWin: wins > 0 ? round2(grossProfit / wins) : null,
    avgLoss: losses > 0 ? round2(grossLoss / losses) : null,
    expectancy: total > 0 ? round2(netPnl / total) : null,
    avgR: rCount > 0 ? round2(rSum / rCount) : null,
    rCount,
    avgPlannedRR: plannedCount > 0 ? round2(plannedSum / plannedCount) : null,
    plannedCount,
    bestDay,
    worstDay,
    bestTrade: bestTrade === null ? null : round2(bestTrade),
    worstTrade: worstTrade === null ? null : round2(worstTrade),
    maxDrawdown: round2(maxDd),
    longestWinStreak: longestWin,
    longestLossStreak: longestLoss,
    equity,
  };
}

// ----- date ranges (all dates are plain YYYY-MM-DD strings, local calendar) -----

export type RangeKey = "today" | "week" | "month" | "lastMonth" | "all" | "custom";

export function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

export function rangeFor(key: RangeKey, now: Date, customFrom = "", customTo = ""): { from: string | null; to: string | null } {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (key === "today") return { from: ymd(now), to: ymd(now) };
  if (key === "week") {
    const dow = (now.getDay() + 6) % 7; // Monday = 0
    const start = new Date(y, m, now.getDate() - dow);
    return { from: ymd(start), to: ymd(now) };
  }
  if (key === "month") return { from: ymd(new Date(y, m, 1)), to: ymd(new Date(y, m + 1, 0)) };
  if (key === "lastMonth") return { from: ymd(new Date(y, m - 1, 1)), to: ymd(new Date(y, m, 0)) };
  if (key === "custom") return { from: customFrom || null, to: customTo || null };
  return { from: null, to: null };
}

export function filterByRange<T extends { trade_date: string }>(trades: T[], from: string | null, to: string | null): T[] {
  return trades.filter((t) => (from === null || t.trade_date >= from) && (to === null || t.trade_date <= to));
}
