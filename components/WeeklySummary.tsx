import { computeStats, round2 } from "@/lib/stats";
import type { DashTrade } from "@/components/DashboardView";

function key(d: Date): string {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function money(n: number, plus = false): string {
  const s = "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (n < 0) return "-" + s;
  return (plus && n > 0 ? "+" : "") + s;
}

export default function WeeklySummary(props: { trades: DashTrade[]; today: Date }) {
  const back = (props.today.getDay() + 6) % 7;
  const start = new Date(props.today.getFullYear(), props.today.getMonth(), props.today.getDate() - back);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const pStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7);
  const pEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
  const a = key(start);
  const b = key(end);
  const pa = key(pStart);
  const pb = key(pEnd);
  const thisWeek = props.trades.filter((t) => t.trade_date >= a && t.trade_date <= b);
  const lastWeek = props.trades.filter((t) => t.trade_date >= pa && t.trade_date <= pb);
  const s = computeStats(thisWeek);
  const p = computeStats(lastWeek);
  const diff = round2(s.netPnl - p.netPnl);
  let best: DashTrade | null = null;
  for (const t of thisWeek) {
    if (!best || t.net_pnl > best.net_pnl) best = t;
  }
  const lab = { fontSize: 12.5, color: "var(--muted)" } as const;
  const val = { fontSize: 20, fontWeight: 800 } as const;
  const green = "#0B7A4B";
  const red = "#B42318";
  return (
    <section className="card rise" style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        <b style={{ fontSize: 16 }}>This week</b>
        <span className="muted" style={{ fontSize: 13 }}>{a} to {b}</span>
      </div>
      {s.total === 0 ? (
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>No trades this week yet. <a href="/trades/new" style={{ fontWeight: 600 }}>Add a trade</a></p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 14 }}>
          <div>
            <div style={lab}>Net P&amp;L</div>
            <div className="num" style={{ ...val, color: s.netPnl > 0 ? green : s.netPnl < 0 ? red : undefined }}>{money(s.netPnl, true)}</div>
            <div style={{ fontSize: 12.5, color: p.total === 0 ? "var(--muted)" : diff >= 0 ? green : red }}>{p.total === 0 ? "No trades last week" : (diff >= 0 ? "▲ " : "▼ ") + money(Math.abs(diff)) + " vs last week"}</div>
          </div>
          <div>
            <div style={lab}>Trades</div>
            <div className="num" style={val}>{s.total}</div>
            <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{p.total === 0 ? "Last week: 0" : "Last week: " + p.total}</div>
          </div>
          <div>
            <div style={lab}>Win rate</div>
            <div className="num" style={val}>{s.winRate === null ? "-" : s.winRate + "%"}</div>
            <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{s.wins} won · {s.losses} lost</div>
          </div>
          <div>
            <div style={lab}>Best trade</div>
            <div className="num" style={{ ...val, color: best && best.net_pnl > 0 ? green : undefined }}>{best ? money(best.net_pnl, true) : "-"}</div>
            <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{best ? best.instrument : ""}</div>
          </div>
        </div>
      )}
    </section>
  );
}
