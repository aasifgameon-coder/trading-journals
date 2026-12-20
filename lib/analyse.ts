import { round2 } from "./stats";

export type AnalyseTrade = {
  trade_date: string; // YYYY-MM-DD
  net_pnl: number;
  instrument: string;
  market_type: string;
  direction: string;
  strategy: string | null;
  followed_plan: boolean | null;
  mistakes: string[];
};

export type GroupStat = {
  key: string;
  n: number;
  wins: number;
  losses: number;
  winRate: number; // percent, wins / n
  netPnl: number;
  avgPnl: number;
  profitFactor: number | null; // null when there are no losses
};

export type Analysis = {
  strategy: GroupStat[];
  instrument: GroupStat[];
  market: GroupStat[];
  direction: GroupStat[];
  weekday: GroupStat[];
  plan: GroupStat[];
  mistake: GroupStat[];
};

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const MARKET_LABELS: Record<string, string> = {
  indian_equity: "Indian equity",
  indian_futures: "Indian futures",
  indian_options: "Indian options",
  forex: "Forex",
  intl_stocks: "International stocks",
  crypto: "Crypto",
  commodities: "Commodities",
};

// Below this many trades a group is too small to say anything about.
export const MIN_SAMPLE = 5;

export function weekdayOf(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

// keyFn returns one key, several keys (a trade can belong to many groups), or null to skip the trade.
export function groupStats(trades: AnalyseTrade[], keyFn: (t: AnalyseTrade) => string | string[] | null): GroupStat[] {
  const map = new Map<string, { n: number; wins: number; losses: number; profit: number; loss: number; net: number }>();
  for (const t of trades) {
    const k = keyFn(t);
    if (k === null) continue;
    const keys = Array.isArray(k) ? Array.from(new Set(k)) : [k];
    const p = Number(t.net_pnl);
    for (const key of keys) {
      const g = map.get(key) ?? { n: 0, wins: 0, losses: 0, profit: 0, loss: 0, net: 0 };
      g.n += 1;
      g.net += p;
      if (p > 0) {
        g.wins += 1;
        g.profit += p;
      } else if (p < 0) {
        g.losses += 1;
        g.loss += -p;
      }
      map.set(key, g);
    }
  }
  const out: GroupStat[] = [];
  map.forEach((g, key) => {
    out.push({
      key,
      n: g.n,
      wins: g.wins,
      losses: g.losses,
      winRate: round2((g.wins / g.n) * 100),
      netPnl: round2(g.net),
      avgPnl: round2(g.net / g.n),
      profitFactor: g.loss > 0 ? round2(g.profit / g.loss) : null,
    });
  });
  return out.sort((a, b) => b.netPnl - a.netPnl);
}

export function analyse(trades: AnalyseTrade[]): Analysis {
  const weekday = groupStats(trades, (t) => weekdayOf(t.trade_date));
  weekday.sort((a, b) => WEEKDAYS.indexOf(a.key) - WEEKDAYS.indexOf(b.key));
  return {
    strategy: groupStats(trades, (t) => t.strategy || "No strategy"),
    instrument: groupStats(trades, (t) => t.instrument.trim().toUpperCase()),
    market: groupStats(trades, (t) => MARKET_LABELS[t.market_type] ?? t.market_type),
    direction: groupStats(trades, (t) => (t.direction === "short" ? "Short" : "Long")),
    weekday,
    plan: groupStats(trades, (t) => (t.followed_plan === true ? "Plan follow kiya" : t.followed_plan === false ? "Plan follow nahi kiya" : null)),
    mistake: groupStats(trades, (t) => (t.mistakes.length > 0 ? t.mistakes : null)),
  };
}
