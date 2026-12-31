"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { resolveJournal } from "@/lib/journal";
import { PRO_PRICE } from "@/lib/pricing";
import PageShell from "@/components/PageShell";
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
  const [journalNo, setJournalNo] = useState(1);
  const [journalName, setJournalName] = useState("Main journal");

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
      const journal = await resolveJournal(supabase, u.user.id);
      setJournalNo(journal);
      if (journal === 2) {
        const jr = await supabase.from("user_profiles").select("second_journal_name").eq("user_id", u.user.id).maybeSingle();
        const jd = jr.data as { second_journal_name: string | null } | null;
        setJournalName(jd && jd.second_journal_name ? jd.second_journal_name : "Journal 2");
      }
      const all: Row[] = [];
      let from = 0;
      const pageSize = 1000;
      while (true) {
        const res = await supabase
          .from("trades")
          .select("*, trading_strategies(name)")
          .eq("journal", journal)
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
    a.download = "trading-journal-" + (journalNo === 2 ? "journal-2-" : "") + range + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (loading) return <PageShell active="export"><p className="muted">Loading...</p></PageShell>;

  if (!allowed) {
    return (
      <PageShell active="export">
        <div className="card rise" style={{ maxWidth: 520, margin: "6vh auto", textAlign: "center" }}>
          <h1 style={{ marginBottom: 6 }}>Export is a Pro feature</h1>
          <p className="muted">Download your trades as CSV or a PDF report with Pro for ₹{PRO_PRICE} per 30 days.</p>
          <a href="/upgrade" className="btn btn-primary" style={{ marginTop: 10 }}>Upgrade to Pro</a>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell active="export">
      <style>{"@media print { .side, .top, .tabbar, .fab, .noprint { display: none !important; } body, .main { background: #FFFFFF !important; } .main { margin: 0 !important; padding: 0 !important; } .card { box-shadow: none !important; } }"}</style>

      <div className="noprint">
        <div className="page-head rise">
          <div>
            <h1>Export</h1>
            <p>Download your trades as CSV or save a PDF report.</p>
          </div>
          <div className="seg" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button key={r.key} type="button" className={r.key === range ? "on" : ""} aria-pressed={r.key === range} onClick={() => setRange(r.key)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="neg">{error}</p> : null}
        <p className="muted" style={{ fontSize: 14 }}>{shown.length} trade(s) in this period.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <button type="button" className="btn btn-primary" disabled={shown.length === 0} style={{ opacity: shown.length === 0 ? 0.5 : 1 }} onClick={downloadCsv}>
            Download CSV
          </button>
          <button type="button" className="btn" disabled={shown.length === 0} style={{ opacity: shown.length === 0 ? 0.5 : 1 }} onClick={() => window.print()}>
            Save as PDF
          </button>
        </div>
        <p className="muted" style={{ fontSize: 13, marginBottom: 16 }}>
          For PDF, the print window opens. Choose &quot;Save as PDF&quot; as the printer, then save.
        </p>
      </div>

      <div className="card rise">
        <h2 style={{ marginBottom: 2 }}>Trading Journals report · {journalName}</h2>
        <div className="muted" style={{ fontSize: 14 }}>{periodLabel()}</div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginTop: 14 }}>
          <div><div className="muted" style={{ fontSize: 12 }}>Trades</div><b className="num">{stats.total}</b></div>
          <div><div className="muted" style={{ fontSize: 12 }}>Net P&amp;L</div><b className={"num " + (stats.netPnl < 0 ? "neg" : "pos")}>{money(stats.netPnl)}</b></div>
          <div><div className="muted" style={{ fontSize: 12 }}>Win rate</div><b className="num">{stats.winRate === null ? "-" : round2(stats.winRate) + "%"}</b></div>
          <div><div className="muted" style={{ fontSize: 12 }}>Profit factor</div><b className="num">{stats.profitFactor === null ? "-" : round2(stats.profitFactor)}</b></div>
          <div><div className="muted" style={{ fontSize: 12 }}>Avg planned R:R</div><b className="num">{formatRR(stats.avgPlannedRR)}</b></div>
          <div><div className="muted" style={{ fontSize: 12 }}>Max drawdown</div><b className="num">{money(stats.maxDrawdown)}</b></div>
        </div>

        <div style={{ overflowX: "auto", marginTop: 16 }}>
          <table className="t" style={{ minWidth: 520 }}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Instrument</th>
                <th>Side</th>
                <th>Strategy</th>
                <th>Planned R:R</th>
                <th className="r">Net P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={i}>
                  <td>{r.trade_date}</td>
                  <td style={{ fontWeight: 600 }}>{r.instrument}</td>
                  <td>{r.direction}</td>
                  <td>{r.strategy || "-"}</td>
                  <td className="num">{formatRR(plannedRR(r.direction, r.entry_price, r.stop_loss, r.take_profit))}</td>
                  <td className={"r num " + (r.net_pnl < 0 ? "neg" : "pos")} style={{ fontWeight: 700 }}>{money(r.net_pnl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageShell>
  );
}
