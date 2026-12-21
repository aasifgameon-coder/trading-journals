"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { computeStats, filterByRange, formatRR, plannedRR, rangeFor, round2, type RangeKey } from "@/lib/stats";

type Row = {
  trade_date: string;
  instrument: string;
  market_type: string;
  direction: string;
  strategy: string;
  entry_price: number | null;
  exit_price: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  risk_amount: number | null;
  r_multiple: number | null;
  followed_plan: boolean | null;
  net_pnl: number;
};

const GREEN = "#0B7A4B";
const RED = "#DC2626";
const INK = "#182230";
const MUTED = "#667085";
const BORDER = "#E5E7EB";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "all", label: "All time" },
  { key: "month", label: "This month" },
  { key: "lastMonth", label: "Last month" },
  { key: "week", label: "This week" },
  { key: "today", label: "Today" },
];

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function money(n: number): string {
  const abs = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return (n < 0 ? "-" : "") + "₹" + abs;
}

function csvText(v: string): string {
  let s = v;
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

function csvNum(v: number | null): string {
  return v === null ? "" : String(v);
}

export default function ExportPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [range, setRange] = useState<RangeKey>("all");
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      const subRes = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", u.user.id).maybeSingle();
      const sub = subRes.data as { plan: string; expires_at: string | null } | null;
      const isPro = !!sub && sub.plan === "pro" && !!sub.expires_at && new Date(sub.expires_at) > new Date();
      const profRes = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      const prof = profRes.data as { role: string } | null;
      const isAdmin = !!prof && prof.role === "admin";
      if (!isPro && !isAdmin) {
        setAllowed(false);
        setLoading(false);
        return;
      }
      setAllowed(true);
      const all: Row[] = [];
      let from = 0;
      const pageSize = 1000;
      while (true) {
        const res = await supabase
          .from("trades")
          .select("*, trading_strategies(name)")
          .order("trade_date", { ascending: true })
          .order("created_at", { ascending: true })
          .range(from, from + pageSize - 1);
        if (res.error) {
          setError("Could not load trades: " + res.error.message);
          setLoading(false);
          return;
        }
        const data = (res.data ?? []) as Record<string, unknown>[];
        for (const r of data) {
          const st = r.trading_strategies as { name?: string } | { name?: string }[] | null;
          const stName = Array.isArray(st) ? st[0]?.name : st?.name;
          all.push({
            trade_date: String(r.trade_date),
            instrument: String(r.instrument ?? ""),
            market_type: String(r.market_type ?? ""),
            direction: String(r.direction ?? ""),
            strategy: stName ? String(stName) : "",
            entry_price: numOrNull(r.entry_price),
            exit_price: numOrNull(r.exit_price),
            stop_loss: numOrNull(r.stop_loss),
            take_profit: numOrNull(r.take_profit),
            risk_amount: numOrNull(r.risk_amount),
            r_multiple: numOrNull(r.r_multiple),
            followed_plan: typeof r.followed_plan === "boolean" ? r.followed_plan : null,
            net_pnl: Number(r.net_pnl ?? 0),
          });
        }
        if (data.length < pageSize) break;
        from += pageSize;
      }
      setRows(all);
      setLoading(false);
    }
    load();
  }, []);

  const bounds = useMemo(() => rangeFor(range, new Date()), [range]);
  const shown = useMemo(() => filterByRange(rows, bounds.from, bounds.to), [rows, bounds]);
  const stats = useMemo(() => computeStats(shown), [shown]);

  function periodLabel(): string {
    const r = RANGES.find((x) => x.key === range);
    const base = r ? r.label : "";
    if (bounds.from && bounds.to) return base + " (" + bounds.from + " to " + bounds.to + ")";
    return base;
  }

  function downloadCsv() {
    const header = ["Date", "Instrument", "Market", "Direction", "Strategy", "Entry", "Exit", "Stop loss", "Take profit", "Planned R:R", "Risk amount", "R result", "Followed plan", "Net P&L"];
    const lines = [header.join(",")];
    for (const r of shown) {
      lines.push(
        [
          csvText(r.trade_date),
          csvText(r.instrument),
          csvText(r.market_type),
          csvText(r.direction),
          csvText(r.strategy),
          csvNum(r.entry_price),
          csvNum(r.exit_price),
          csvNum(r.stop_loss),
          csvNum(r.take_profit),
          csvText(formatRR(plannedRR(r.direction, r.entry_price, r.stop_loss, r.take_profit))),
          csvNum(r.risk_amount),
          csvNum(r.r_multiple),
          r.followed_plan === null ? "" : r.followed_plan ? "Yes" : "No",
          csvNum(round2(r.net_pnl)),
        ].join(",")
      );
    }
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "trading-journal-" + range + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const chip = (active: boolean): React.CSSProperties => ({
    padding: "8px 14px",
    borderRadius: 999,
    border: "1px solid " + (active ? GREEN : BORDER),
    background: active ? "#E8F6EF" : "#FFFFFF",
    color: active ? GREEN : INK,
    fontSize: 14,
    cursor: "pointer",
  });
  const btn: React.CSSProperties = { padding: "12px 18px", borderRadius: 10, border: "none", background: "#16A36A", color: "#FFFFFF", fontSize: 16, fontWeight: 600, cursor: "pointer" };
  const btn2: React.CSSProperties = { padding: "12px 18px", borderRadius: 10, border: "1px solid " + BORDER, background: "#FFFFFF", color: INK, fontSize: 16, fontWeight: 600, cursor: "pointer" };
  const th: React.CSSProperties = { textAlign: "left", padding: "6px 8px", borderBottom: "1px solid " + BORDER, color: MUTED, fontWeight: 600, whiteSpace: "nowrap" };
  const td: React.CSSProperties = { padding: "6px 8px", borderBottom: "1px solid " + BORDER, whiteSpace: "nowrap" };

  if (loading) return <main style={{ padding: 20, color: MUTED }}>Loading...</main>;

  if (!allowed) {
    return (
      <main style={{ maxWidth: 520, margin: "10vh auto", padding: 24, textAlign: "center" }}>
        <h1 style={{ fontSize: 24, color: INK }}>Export is a Pro feature</h1>
        <p style={{ color: MUTED }}>Download your trades as CSV or a PDF report with Pro for ₹149 per month.</p>
        <a href="/upgrade" style={{ display: "inline-block", padding: "12px 20px", borderRadius: 10, background: "#16A36A", color: "#FFFFFF", textDecoration: "none", fontWeight: 600 }}>Upgrade to Pro</a>
        <div style={{ marginTop: 14 }}><a href="/dashboard" style={{ color: GREEN, fontSize: 15 }}>← Dashboard</a></div>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <style>{"@media print { .noprint { display: none !important; } body { background: #FFFFFF !important; } }"}</style>

      <div className="noprint">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <h1 style={{ fontSize: 24, color: INK, margin: 0 }}>Export</h1>
          <a href="/dashboard" style={{ color: GREEN, fontSize: 15 }}>← Dashboard</a>
        </div>
        {error ? <p style={{ color: RED }}>{error}</p> : null}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
          {RANGES.map((r) => (
            <button key={r.key} type="button" style={chip(range === r.key)} onClick={() => setRange(r.key)}>
              {r.label}
            </button>
          ))}
        </div>
        <p style={{ color: MUTED, fontSize: 14 }}>{shown.length} trade(s) in this period.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
          <button type="button" style={{ ...btn, opacity: shown.length === 0 ? 0.5 : 1 }} disabled={shown.length === 0} onClick={downloadCsv}>
            Download CSV
          </button>
          <button type="button" style={{ ...btn2, opacity: shown.length === 0 ? 0.5 : 1 }} disabled={shown.length === 0} onClick={() => window.print()}>
            Save as PDF
          </button>
        </div>
        <p style={{ color: MUTED, fontSize: 13 }}>
          For PDF, the print window opens. Choose "Save as PDF" as the printer, then save.
        </p>
      </div>

      <div style={{ background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 16 }}>
        <h2 style={{ fontSize: 20, color: INK, margin: 0 }}>Trading Journals report</h2>
        <div style={{ color: MUTED, fontSize: 14, marginTop: 4 }}>{periodLabel()}</div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginTop: 14 }}>
          <div><div style={{ color: MUTED, fontSize: 12 }}>Trades</div><b style={{ color: INK }}>{stats.total}</b></div>
          <div><div style={{ color: MUTED, fontSize: 12 }}>Net P&amp;L</div><b style={{ color: stats.netPnl < 0 ? RED : GREEN }}>{money(stats.netPnl)}</b></div>
          <div><div style={{ color: MUTED, fontSize: 12 }}>Win rate</div><b style={{ color: INK }}>{stats.winRate === null ? "-" : round2(stats.winRate) + "%"}</b></div>
          <div><div style={{ color: MUTED, fontSize: 12 }}>Profit factor</div><b style={{ color: INK }}>{stats.profitFactor === null ? "-" : round2(stats.profitFactor)}</b></div>
          <div><div style={{ color: MUTED, fontSize: 12 }}>Avg planned R:R</div><b style={{ color: INK }}>{formatRR(stats.avgPlannedRR)}</b></div>
          <div><div style={{ color: MUTED, fontSize: 12 }}>Max drawdown</div><b style={{ color: INK }}>{money(stats.maxDrawdown)}</b></div>
        </div>

        <div style={{ overflowX: "auto", marginTop: 16 }}>
          <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 13 }}>
            <thead>
              <tr>
                <th style={th}>Date</th>
                <th style={th}>Instrument</th>
                <th style={th}>Side</th>
                <th style={th}>Strategy</th>
                <th style={th}>Planned R:R</th>
                <th style={th}>Net P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={i}>
                  <td style={td}>{r.trade_date}</td>
                  <td style={td}>{r.instrument}</td>
                  <td style={td}>{r.direction}</td>
                  <td style={td}>{r.strategy || "-"}</td>
                  <td style={td}>{formatRR(plannedRR(r.direction, r.entry_price, r.stop_loss, r.take_profit))}</td>
                  <td style={{ ...td, color: r.net_pnl < 0 ? RED : GREEN }}>{money(r.net_pnl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
