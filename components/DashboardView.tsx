"use client";
import { useState } from "react";
import { computeStats, dailyPnl, filterByRange, formatRR, rangeFor, round2 } from "@/lib/stats";
import type { RangeKey, TradeRow } from "@/lib/stats";

export type DashTrade = TradeRow & { id: string; instrument: string; direction: string };

type Props = {
  trades: DashTrade[]; // sorted oldest first
  startingBalance: number;
  plan: string;
  email: string;
  isAdmin?: boolean;
  today?: Date;
};

const GREEN = "#0B7A4B";
const RED = "#DC2626";
const INK = "#182230";
const MUTED = "#667085";
const BORDER = "#E5E7EB";

const card = { background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 18, boxShadow: "0 1px 2px rgba(16,24,40,0.05)" } as const;

function money(n: number, plus = false): string {
  const s = "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (n < 0) return "-" + s;
  return (plus && n > 0 ? "+" : "") + s;
}

function tone(n: number | null): string {
  if (n === null || n === 0) return INK;
  return n > 0 ? GREEN : RED;
}

function shortDate(d: string): string {
  const parts = d.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return Number(parts[2]) + " " + months[Number(parts[1]) - 1];
}

const FILTERS: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "lastMonth", label: "Last month" },
  { key: "custom", label: "Custom" },
  { key: "all", label: "All time" },
];

function Kpi(props: { label: string; value: string; sub: string; color: string }) {
  return (
    <div style={{ ...card, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ fontSize: 13, color: MUTED }}>{props.label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: props.color }}>{props.value}</div>
      <div style={{ fontSize: 12, color: MUTED }}>{props.sub}</div>
    </div>
  );
}

function EquityCurve(props: { equity: number[] }) {
  const eq = props.equity;
  if (eq.length < 2) return <p style={{ color: MUTED }}>You need at least 2 trades to show the curve.</p>;
  const lo = Math.min(0, ...eq);
  const hi = Math.max(0, ...eq);
  const span = hi - lo || 1;
  const pts = eq.map((v, i) => {
    const x = (i * 600) / (eq.length - 1);
    const y = 190 - ((v - lo) / span) * 170;
    return x.toFixed(1) + " " + y.toFixed(1);
  });
  const line = "M" + pts.join(" L");
  const zeroY = (190 - ((0 - lo) / span) * 170).toFixed(1);
  const up = eq[eq.length - 1] >= 0;
  return (
    <svg viewBox="0 0 600 200" width="100%" role="img" aria-label="Equity curve" style={{ display: "block" }}>
      <line x1="0" y1={zeroY} x2="600" y2={zeroY} stroke={BORDER} strokeDasharray="4 4" />
      <path d={line + " L600 " + zeroY + " L0 " + zeroY + " Z"} fill={up ? "#16A36A" : RED} fillOpacity="0.1" />
      <path d={line} fill="none" stroke={up ? "#16A36A" : RED} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function DailyBars(props: { days: { date: string; pnl: number }[] }) {
  const days = props.days.slice(-30);
  if (days.length === 0) return <p style={{ color: MUTED }}>No trades in this range.</p>;
  const maxAbs = Math.max(...days.map((d) => Math.abs(d.pnl))) || 1;
  const slot = 600 / days.length;
  const w = Math.max(2, Math.min(28, slot * 0.7));
  return (
    <svg viewBox="0 0 600 200" width="100%" role="img" aria-label="Daily profit and loss" style={{ display: "block" }}>
      <line x1="0" y1="100" x2="600" y2="100" stroke={BORDER} />
      {days.map((d, i) => {
        const h = Math.max(1, (Math.abs(d.pnl) / maxAbs) * 90);
        const x = i * slot + (slot - w) / 2;
        const y = d.pnl >= 0 ? 100 - h : 100;
        return <rect key={d.date} x={x} y={y} width={w} height={h} rx="2" fill={d.pnl >= 0 ? "#16A36A" : RED}><title>{d.date + ": " + money(d.pnl, true)}</title></rect>;
      })}
    </svg>
  );
}

function Calendar(props: { trades: DashTrade[]; today: Date }) {
  const y = props.today.getFullYear();
  const m = props.today.getMonth();
  const prefix = y + "-" + String(m + 1).padStart(2, "0") + "-";
  const monthTrades = props.trades.filter((t) => t.trade_date.startsWith(prefix));
  const byDay: Record<string, number> = {};
  dailyPnl(monthTrades).forEach((d) => {
    byDay[d.date] = d.pnl;
  });
  const maxAbs = Math.max(1, ...Object.values(byDay).map((v) => Math.abs(v)));
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4, marginBottom: 4 }}>
        {names.map((n) => <div key={n} style={{ fontSize: 11, color: MUTED, textAlign: "center" }}>{n}</div>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
        {cells.map((d, i) => {
          if (d === null) return <div key={"e" + i} />;
          const key = prefix + String(d).padStart(2, "0");
          const v = byDay[key];
          let bg = "#EEF1F5";
          if (v !== undefined && v !== 0) {
            const a = 0.25 + 0.6 * (Math.abs(v) / maxAbs);
            bg = v > 0 ? "rgba(22,163,106," + a.toFixed(2) + ")" : "rgba(220,38,38," + a.toFixed(2) + ")";
          }
          return (
            <div key={key} title={v === undefined ? key : key + ": " + money(v, true)} style={{ aspectRatio: "1 / 1", borderRadius: 6, background: bg, color: INK, fontSize: 11, display: "flex", alignItems: "flex-start", justifyContent: "flex-start", padding: 3, boxSizing: "border-box" }}>{d}</div>
          );
        })}
      </div>
    </div>
  );
}

export default function DashboardView(props: Props) {
  const today = props.today ?? new Date();
  const [range, setRange] = useState<RangeKey>("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const all = props.trades;
  const allStats = computeStats(all);
  const balance = round2(props.startingBalance + allStats.netPnl);

  const r = rangeFor(range, today, from, to);
  const shown = filterByRange(all, r.from, r.to);
  const s = computeStats(shown);
  const days = dailyPnl(shown);

  const months: Record<string, DashTrade[]> = {};
  all.forEach((t) => {
    const k = t.trade_date.slice(0, 7);
    (months[k] = months[k] ?? []).push(t);
  });
  const monthRows = Object.keys(months)
    .sort()
    .reverse()
    .slice(0, 12)
    .map((k) => ({ month: k, st: computeStats(months[k]) }));

  const recent = [...all].reverse().slice(0, 6);

  if (all.length === 0) {
    return (
      <main style={{ maxWidth: 520, margin: "10vh auto", padding: 24, textAlign: "center" }}>
        <h1>Welcome to Trading Journals</h1>
        <p style={{ color: MUTED }}>You have no trades yet. Add your first trade and your numbers and charts will appear here.</p>
        <a href="/trades/new" style={{ display: "inline-block", padding: "12px 20px", borderRadius: 10, background: "#0D7F51", color: "#fff", textDecoration: "none" }}>Add your first trade</a>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: 20, color: INK }}>
      <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0 }}>Dashboard</h1>
          <div style={{ fontSize: 14, color: MUTED }}>{props.email} · Plan: {props.plan}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a href="/trades/new" style={{ padding: "10px 16px", borderRadius: 10, background: "#0D7F51", color: "#fff", textDecoration: "none" }}>Add trade</a>
          <a href="/trades" style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid " + BORDER, background: "#fff", color: INK, textDecoration: "none" }}>All trades</a>
          <a href="/analyse" style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid " + BORDER, background: "#fff", color: INK, textDecoration: "none" }}>Analyse</a>
          <a href="/export" style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid " + BORDER, background: "#fff", color: INK, textDecoration: "none" }}>Export</a>
          <a href="/upgrade" style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid " + BORDER, background: "#fff", color: INK, textDecoration: "none" }}>{props.plan === "pro" ? "My plan" : "Upgrade"}</a>
          {props.isAdmin ? <a href="/admin" style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid " + BORDER, background: "#fff", color: INK, textDecoration: "none" }}>Admin</a> : null}
        </div>
      </header>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        {FILTERS.map((f) => {
          const on = f.key === range;
          return (
            <button key={f.key} type="button" onClick={() => setRange(f.key)} style={{ padding: "8px 14px", borderRadius: 999, fontSize: 14, cursor: "pointer", border: "1px solid " + (on ? INK : BORDER), background: on ? INK : "#fff", color: on ? "#fff" : "#475467" }}>{f.label}</button>
          );
        })}
      </div>
      {range === "custom" && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <label style={{ fontSize: 13, color: MUTED }}>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid " + BORDER, fontSize: 15 }} /></label>
          <label style={{ fontSize: 13, color: MUTED }}>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid " + BORDER, fontSize: 15 }} /></label>
        </div>
      )}
      <p style={{ fontSize: 13, color: MUTED, margin: "8px 0 16px" }}>
        {r.from || r.to ? "Showing: " + (r.from ?? "start") + " to " + (r.to ?? "today") : "Showing: all time"} · {s.total} trades
      </p>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 16 }}>
        <Kpi label="Net profit / loss" value={money(s.netPnl, true)} sub="After charges" color={tone(s.netPnl)} />
        <Kpi label="Current balance" value={money(balance)} sub={"Start " + money(props.startingBalance) + " · all time"} color={INK} />
        <Kpi label="Win rate" value={s.winRate === null ? "-" : s.winRate + "%"} sub={s.wins + " of " + s.total + " trades"} color={INK} />
        <Kpi label="Total trades" value={String(s.total)} sub={s.breakeven + " breakeven"} color={INK} />
        <Kpi label="Average planned R:R" value={formatRR(s.avgPlannedRR)} sub={s.plannedCount + " trades with a stop loss and take profit"} color={INK} />
        <Kpi label="Average R (result)" value={s.avgR === null ? "-" : (s.avgR > 0 ? "+" : "") + s.avgR + "R"} sub={"Actual result, " + s.rCount + " trades"} color={tone(s.avgR)} />
        <Kpi label="Profit factor" value={s.profitFactor === null ? "-" : String(s.profitFactor)} sub={s.profitFactor === null ? "No losses yet or too little data" : "Gross profit / gross loss"} color={INK} />
        <Kpi label="Winning trades" value={String(s.wins)} sub={s.avgWin === null ? "-" : "Avg " + money(s.avgWin)} color={GREEN} />
        <Kpi label="Losing trades" value={String(s.losses)} sub={s.avgLoss === null ? "-" : "Avg " + money(s.avgLoss)} color={RED} />
        <Kpi label="Best day" value={s.bestDay ? money(s.bestDay.pnl, true) : "-"} sub={s.bestDay ? shortDate(s.bestDay.date) : "-"} color={tone(s.bestDay ? s.bestDay.pnl : null)} />
        <Kpi label="Worst day" value={s.worstDay ? money(s.worstDay.pnl, true) : "-"} sub={s.worstDay ? shortDate(s.worstDay.date) : "-"} color={tone(s.worstDay ? s.worstDay.pnl : null)} />
      </section>

      <section style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div style={{ ...card, flex: "2 1 380px", minWidth: 0 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Equity curve</h2>
          <EquityCurve equity={s.equity} />
        </div>
        <div style={{ ...card, flex: "1 1 300px", minWidth: 0 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Daily P&amp;L</h2>
          <DailyBars days={days} />
        </div>
      </section>

      <section style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div style={{ ...card, flex: "1 1 320px", minWidth: 0 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Trading calendar</h2>
          <Calendar trades={all} today={today} />
        </div>
        <div style={{ ...card, flex: "1 1 320px", minWidth: 0 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Monthly performance</h2>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 280, borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ color: MUTED, fontSize: 13, textAlign: "left" }}>
                  <th style={{ padding: "6px 4px", fontWeight: 500 }}>Month</th>
                  <th style={{ padding: "6px 4px", fontWeight: 500, textAlign: "right" }}>Trades</th>
                  <th style={{ padding: "6px 4px", fontWeight: 500, textAlign: "right" }}>Win rate</th>
                  <th style={{ padding: "6px 4px", fontWeight: 500, textAlign: "right" }}>Net P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {monthRows.map((row) => (
                  <tr key={row.month} style={{ borderTop: "1px solid #EEF1F5" }}>
                    <td style={{ padding: "10px 4px" }}>{row.month}</td>
                    <td style={{ padding: "10px 4px", textAlign: "right" }}>{row.st.total}</td>
                    <td style={{ padding: "10px 4px", textAlign: "right" }}>{row.st.winRate === null ? "-" : row.st.winRate + "%"}</td>
                    <td style={{ padding: "10px 4px", textAlign: "right", fontWeight: 600, color: tone(row.st.netPnl) }}>{money(row.st.netPnl, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section style={{ ...card, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16 }}>Recent trades</h2>
          <a href="/trades" style={{ fontSize: 14 }}>View all</a>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 420, borderCollapse: "collapse", fontSize: 14 }}>
            <tbody>
              {recent.map((t) => (
                <tr key={t.id} style={{ borderTop: "1px solid #EEF1F5" }}>
                  <td style={{ padding: "10px 4px", color: MUTED }}>{shortDate(t.trade_date)}</td>
                  <td style={{ padding: "10px 4px", fontWeight: 600 }}>{t.instrument}</td>
                  <td style={{ padding: "10px 4px" }}>{t.direction === "long" ? "Long" : "Short"}</td>
                  <td style={{ padding: "10px 4px", textAlign: "right", fontWeight: 600, color: tone(Number(t.net_pnl)) }}>{money(Number(t.net_pnl), true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p style={{ fontSize: 12, color: MUTED }}>Win rate = winning trades / total trades. A breakeven trade counts as neither a win nor a loss.</p>
    </main>
  );
}
