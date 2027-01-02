"use client";
import { useState } from "react";
import AppShell from "@/components/AppShell";
import AnimatedNumber from "@/components/AnimatedNumber";
import Icon from "@/components/Icon";
import WeeklySummary from "@/components/WeeklySummary";
import type { IconName } from "@/components/Icon";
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

const BRAND = "#12A874";
const LOSS = "#E5484D";

export function money(n: number, plus = false): string {
  const s = "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (n < 0) return "-" + s;
  return (plus && n > 0 ? "+" : "") + s;
}

function tone(n: number | null): string {
  if (n === null || n === 0) return "";
  return n > 0 ? "pos" : "neg";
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

function Kpi(props: { label: string; icon: IconName; value: React.ReactNode; sub: string; cls?: string; i: number }) {
  return (
    <div className="card kpi rise" style={{ ["--i" as string]: props.i }}>
      <div className="lab"><Icon name={props.icon} size={16} />{props.label}</div>
      <div className={"val num " + (props.cls ?? "")}>{props.value}</div>
      <div className="sub">{props.sub}</div>
    </div>
  );
}

function Mini(props: { label: string; value: string; sub: string; cls?: string }) {
  return (
    <div className="card">
      <div className="lab">{props.label}</div>
      <div className={"val num " + (props.cls ?? "")}>{props.value}</div>
      <div className="sub">{props.sub}</div>
    </div>
  );
}

function EquityCurve(props: { equity: number[] }) {
  const eq = props.equity;
  if (eq.length < 2) return <p className="muted">You need at least 2 trades to show the curve.</p>;
  const lo = Math.min(0, ...eq);
  const hi = Math.max(0, ...eq);
  const span = hi - lo || 1;
  const X = (i: number) => 8 + (i * 584) / (eq.length - 1);
  const Y = (v: number) => 186 - ((v - lo) / span) * 160;
  const line = "M" + eq.map((v, i) => X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(" L");
  const zeroY = Y(0).toFixed(1);
  const up = eq[eq.length - 1] >= 0;
  const col = up ? BRAND : LOSS;
  const lastX = X(eq.length - 1).toFixed(1);
  const lastY = Y(eq[eq.length - 1]).toFixed(1);
  return (
    <svg viewBox="0 0 600 200" width="100%" role="img" aria-label="Equity curve" style={{ display: "block" }}>
      <line x1="0" y1={zeroY} x2="600" y2={zeroY} stroke="#E5E9F2" strokeDasharray="4 4" />
      <path className="fade-in" d={line + " L592 " + zeroY + " L8 " + zeroY + " Z"} fill={col} fillOpacity="0.14" />
      <path className="draw" pathLength={1} d={line} fill="none" stroke={col} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle className="fade-in" cx={lastX} cy={lastY} r="4.5" fill={col} stroke="#FFFFFF" strokeWidth="2" />
    </svg>
  );
}

function DailyBars(props: { days: { date: string; pnl: number }[] }) {
  const days = props.days.slice(-30);
  if (days.length === 0) return <p className="muted">No trades in this range.</p>;
  const maxAbs = Math.max(...days.map((d) => Math.abs(d.pnl))) || 1;
  const slot = 600 / days.length;
  const w = Math.max(3, Math.min(26, slot * 0.66));
  return (
    <svg viewBox="0 0 600 200" width="100%" role="img" aria-label="Daily profit and loss" style={{ display: "block" }}>
      <line x1="0" y1="100" x2="600" y2="100" stroke="#E5E9F2" />
      {days.map((d, i) => {
        const h = Math.max(2, (Math.abs(d.pnl) / maxAbs) * 88);
        const x = i * slot + (slot - w) / 2;
        const y = d.pnl >= 0 ? 100 - h : 100;
        return (
          <rect key={d.date} className="bar" style={{ animationDelay: i * 25 + "ms" }} x={x} y={y} width={w} height={h} rx="3" fill={d.pnl >= 0 ? BRAND : LOSS}>
            <title>{d.date + ": " + money(d.pnl, true)}</title>
          </rect>
        );
      })}
    </svg>
  );
}

function shortMoney(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "+";
  if (a >= 100000) return sign + (a / 100000).toFixed(1).replace(/\.0$/, "") + "L";
  if (a >= 1000) return sign + (a / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return sign + Math.round(a);
}

function Calendar(props: { trades: DashTrade[]; today: Date }) {
  const [year, setYear] = useState(props.today.getFullYear());
  const [month, setMonth] = useState(props.today.getMonth());
  const [picked, setPicked] = useState("");
  const prefix = year + "-" + String(month + 1).padStart(2, "0") + "-";
  const todayKey = props.today.getFullYear() + "-" + String(props.today.getMonth() + 1).padStart(2, "0") + "-" + String(props.today.getDate()).padStart(2, "0");
  const monthTrades = props.trades.filter((t) => t.trade_date.startsWith(prefix));
  const byDay: Record<string, { pnl: number; n: number }> = {};
  dailyPnl(monthTrades).forEach((d) => {
    byDay[d.date] = { pnl: d.pnl, n: d.count };
  });
  const vals = Object.values(byDay);
  const maxAbs = Math.max(1, ...vals.map((v) => Math.abs(v.pnl)));
  const net = round2(vals.reduce((a, v) => a + v.pnl, 0));
  const green = vals.filter((v) => v.pnl > 0).length;
  const red = vals.filter((v) => v.pnl < 0).length;
  const best = vals.length ? Math.max(...vals.map((v) => v.pnl)) : 0;
  const worst = vals.length ? Math.min(...vals.map((v) => v.pnl)) : 0;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weeks: { label: string; pnl: number; n: number }[] = [];
  for (let w = 0; w < cells.length / 7; w++) {
    let wp = 0;
    let wn = 0;
    let a = 0;
    let b = 0;
    for (let i = 0; i < 7; i++) {
      const d = cells[w * 7 + i];
      if (!d) continue;
      if (!a) a = d;
      b = d;
      const v = byDay[prefix + String(d).padStart(2, "0")];
      if (v) {
        wp += v.pnl;
        wn += v.n;
      }
    }
    weeks.push({ label: "Week " + (w + 1) + " (" + a + "-" + b + ")", pnl: round2(wp), n: wn });
  }
  const title = new Date(year, month, 1).toLocaleString("en-IN", { month: "long", year: "numeric" });
  const dayTrades = picked ? props.trades.filter((t) => t.trade_date === picked) : [];
  function go(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setPicked("");
  }
  const stat = { fontSize: 12, color: "var(--muted)" } as const;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => go(-1)} aria-label="Previous month">‹</button>
          <b style={{ minWidth: 128, textAlign: "center" }}>{title}</b>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => go(1)} aria-label="Next month">›</button>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => { setYear(props.today.getFullYear()); setMonth(props.today.getMonth()); setPicked(""); }}>Today</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginBottom: 12 }}>
        <div><div style={stat}>Month P&amp;L</div><b className="num" style={{ fontSize: 14, color: net > 0 ? "#0B7A4B" : net < 0 ? "#B42318" : undefined }}>{money(net, true)}</b></div>
        <div><div style={stat}>Green / Red</div><b className="num" style={{ fontSize: 14 }}>{green} / {red}</b></div>
        <div><div style={stat}>Best day</div><b className="num" style={{ fontSize: 14, color: "#0B7A4B" }}>{vals.length ? money(best, true) : "-"}</b></div>
        <div><div style={stat}>Worst day</div><b className="num" style={{ fontSize: 14, color: "#B42318" }}>{vals.length ? money(worst, true) : "-"}</b></div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
        {names.map((n) => <div key={n} style={{ fontSize: 11.5, textAlign: "center", color: "var(--muted)", fontWeight: 600 }}>{n}</div>)}
        {cells.map((d, i) => {
          if (d === null) return <div key={"e" + i} />;
          const key = prefix + String(d).padStart(2, "0");
          const v = byDay[key];
          const a = v ? 0.14 + 0.4 * Math.min(1, Math.abs(v.pnl) / maxAbs) : 0;
          const bg = v ? (v.pnl > 0 ? "rgba(18,168,116," + a.toFixed(2) + ")" : v.pnl < 0 ? "rgba(229,72,77," + a.toFixed(2) + ")" : "var(--soft)") : "transparent";
          const sel = picked === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setPicked(sel ? "" : key)}
              style={{ minHeight: 58, padding: "4px 3px", borderRadius: 9, border: sel ? "2px solid var(--brand)" : key === todayKey ? "1.5px solid var(--ink)" : "1px solid var(--line)", background: bg, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", font: "inherit", color: "var(--ink)" }}
            >
              <span style={{ fontSize: 11.5, alignSelf: "flex-start", color: "var(--muted)" }}>{d}</span>
              {v ? (
                <span>
                  <b className="num" style={{ display: "block", fontSize: 12, color: v.pnl >= 0 ? "#0B7A4B" : "#B42318" }}>{shortMoney(v.pnl)}</b>
                  <span style={{ fontSize: 10.5, color: "var(--muted)" }}>{v.n} {v.n === 1 ? "trade" : "trades"}</span>
                </span>
              ) : <span />}
            </button>
          );
        })}
      </div>

      {picked ? (
        <div style={{ marginTop: 12, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
          <b style={{ fontSize: 14 }}>{picked}</b>
          {dayTrades.length === 0 ? <div className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>No trades on this day.</div> : null}
          {dayTrades.map((t) => (
            <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13.5 }}>
              <span><b>{t.instrument}</b> <span className="muted">{t.direction}</span></span>
              <b className="num" style={{ color: t.net_pnl > 0 ? "#0B7A4B" : t.net_pnl < 0 ? "#B42318" : undefined }}>{money(t.net_pnl, true)}</b>
            </div>
          ))}
        </div>
      ) : null}

      <div style={{ marginTop: 12, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
        <b style={{ fontSize: 14 }}>Weekly totals</b>
        {weeks.map((w, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 13 }}>
            <span>{w.label} <span className="muted">· {w.n} {w.n === 1 ? "trade" : "trades"}</span></span>
            <b className="num" style={{ color: w.pnl > 0 ? "#0B7A4B" : w.pnl < 0 ? "#B42318" : undefined }}>{w.n ? money(w.pnl, true) : "-"}</b>
          </div>
        ))}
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
      <AppShell active="dashboard" email={props.email} plan={props.plan} isAdmin={props.isAdmin}>
        <div className="card rise" style={{ maxWidth: 520, margin: "8vh auto", textAlign: "center", padding: 32 }}>
          <div className="brand-mark" style={{ margin: "0 auto 14px", width: 44, height: 44, borderRadius: 12 }}><Icon name="book" size={22} /></div>
          <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>Welcome to Trading Journals</h1>
          <p className="muted" style={{ margin: "0 0 20px" }}>You have no trades yet. Add your first trade and your numbers and charts will appear here.</p>
          <a href="/trades/new" className="btn btn-primary btn-lg"><Icon name="plus" size={18} />Add your first trade</a>
        </div>
      </AppShell>
    );
  }

  const rangeText = r.from || r.to ? "Showing: " + (r.from ?? "start") + " to " + (r.to ?? "today") : "Showing: all time";

  return (
    <AppShell active="dashboard" email={props.email} plan={props.plan} isAdmin={props.isAdmin}>
      <div className="page-head rise">
        <div>
          <h1>Dashboard</h1>
          <p>{rangeText} · {s.total} trades</p>
        </div>
        <div className="seg" role="group" aria-label="Date range">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" className={f.key === range ? "on" : ""} aria-pressed={f.key === range} onClick={() => setRange(f.key)}>{f.label}</button>
          ))}
        </div>
      </div>

      {range === "custom" && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <label className="muted" style={{ fontSize: 13 }}>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid var(--line)", background: "#FFFFFF", color: "var(--ink)", fontSize: 15, marginLeft: 4 }} /></label>
          <label className="muted" style={{ fontSize: 13 }}>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid var(--line)", background: "#FFFFFF", color: "var(--ink)", fontSize: 15, marginLeft: 4 }} /></label>
        </div>
      )}

      <WeeklySummary trades={all} today={today} />

      <section className="grid kpis">
        <Kpi i={1} icon="trending" label="Net profit / loss" value={<AnimatedNumber value={s.netPnl} format={(n) => money(round2(n), true)} />} sub="After charges" cls={tone(s.netPnl)} />
        <Kpi i={2} icon="target" label="Win rate" value={s.winRate === null ? "-" : <AnimatedNumber value={s.winRate} format={(n) => Math.round(n * 10) / 10 + "%"} />} sub={s.wins + " of " + s.total + " trades"} />
        <Kpi i={3} icon="chart" label="Profit factor" value={s.profitFactor === null ? "-" : String(s.profitFactor)} sub={s.profitFactor === null ? "No losses yet or too little data" : "Gross profit / gross loss"} />
        <Kpi i={4} icon="book" label="Average planned R:R" value={formatRR(s.avgPlannedRR)} sub={s.plannedCount + " trades with a stop loss and take profit"} />
      </section>

      <section className="grid mini" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        <Mini label="Current balance" value={money(balance)} sub={"Start " + money(props.startingBalance) + " · all time"} />
        <Mini label="Total trades" value={String(s.total)} sub={s.breakeven + " breakeven"} />
        <Mini label="Average R (result)" value={s.avgR === null ? "-" : (s.avgR > 0 ? "+" : "") + s.avgR + "R"} sub={"Actual result, " + s.rCount + " trades"} cls={tone(s.avgR)} />
        <Mini label="Winning trades" value={String(s.wins)} sub={s.avgWin === null ? "-" : "Avg " + money(s.avgWin)} cls="pos" />
        <Mini label="Losing trades" value={String(s.losses)} sub={s.avgLoss === null ? "-" : "Avg " + money(s.avgLoss)} cls="neg" />
        <Mini label="Best day" value={s.bestDay ? money(s.bestDay.pnl, true) : "-"} sub={s.bestDay ? shortDate(s.bestDay.date) : "-"} cls={tone(s.bestDay ? s.bestDay.pnl : null)} />
        <Mini label="Worst day" value={s.worstDay ? money(s.worstDay.pnl, true) : "-"} sub={s.worstDay ? shortDate(s.worstDay.date) : "-"} cls={tone(s.worstDay ? s.worstDay.pnl : null)} />
      </section>

      <section className="two">
        <div className="card rise" style={{ ["--i" as string]: 5 }}>
          <h2><Icon name="trending" size={17} />Equity curve</h2>
          <EquityCurve equity={s.equity} />
        </div>
        <div className="card rise" style={{ ["--i" as string]: 6 }}>
          <h2><Icon name="chart" size={17} />Daily P&amp;L</h2>
          <DailyBars days={days} />
        </div>
      </section>

      <section className="two even">
        <div className="card rise" style={{ ["--i" as string]: 7 }}>
          <h2><Icon name="calendar" size={17} />Trading calendar</h2>
          <Calendar trades={all} today={today} />
        </div>
        <div className="card rise" style={{ ["--i" as string]: 8 }}>
          <h2><Icon name="list" size={17} />Monthly performance</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="t" style={{ minWidth: 280 }}>
              <thead>
                <tr>
                  <th>Month</th>
                  <th className="r">Trades</th>
                  <th className="r">Win rate</th>
                  <th className="r">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {monthRows.map((row) => (
                  <tr key={row.month}>
                    <td>{row.month}</td>
                    <td className="r num">{row.st.total}</td>
                    <td className="r num">{row.st.winRate === null ? "-" : row.st.winRate + "%"}</td>
                    <td className={"r num " + tone(row.st.netPnl)} style={{ fontWeight: 700 }}>{money(row.st.netPnl, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="card rise" style={{ marginTop: 14, ["--i" as string]: 9 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h2><Icon name="list" size={17} />Recent trades</h2>
          <a href="/trades" style={{ fontSize: 14, fontWeight: 600 }}>View all</a>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="t" style={{ minWidth: 420 }}>
            <tbody>
              {recent.map((t) => (
                <tr key={t.id}>
                  <td className="muted">{shortDate(t.trade_date)}</td>
                  <td style={{ fontWeight: 700 }}>{t.instrument}</td>
                  <td><span className={"tag " + (t.direction === "long" ? "long" : "short")}>{t.direction === "long" ? "Long" : "Short"}</span></td>
                  <td className={"r num " + tone(Number(t.net_pnl))} style={{ fontWeight: 700 }}>{money(Number(t.net_pnl), true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="muted" style={{ fontSize: 12.5, marginTop: 14 }}>Win rate = winning trades / total trades. A breakeven trade counts as neither a win nor a loss.</p>
    </AppShell>
  );
}
