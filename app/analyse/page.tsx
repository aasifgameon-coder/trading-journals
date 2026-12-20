"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { computeStats, filterByRange, rangeFor } from "@/lib/stats";
import type { RangeKey } from "@/lib/stats";
import { analyse, MIN_SAMPLE } from "@/lib/analyse";
import type { AnalyseTrade, GroupStat } from "@/lib/analyse";

type Row = AnalyseTrade & { id: string };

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

function money(n: number, sign = false): string {
  const abs = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (n < 0) return "-₹" + abs;
  return (sign && n > 0 ? "+" : "") + "₹" + abs;
}

function tone(n: number): string {
  return n > 0 ? GREEN : n < 0 ? RED : INK;
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function Table(props: { title: string; hint?: string; rows: GroupStat[]; empty: string }) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 16, marginBottom: 14 }}>
      <div style={{ fontSize: 17, fontWeight: 600, color: INK }}>{props.title}</div>
      {props.hint ? <div style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>{props.hint}</div> : null}
      {props.rows.length === 0 ? (
        <div style={{ marginTop: 10, color: MUTED, fontSize: 14 }}>{props.empty}</div>
      ) : (
        <div style={{ overflowX: "auto", marginTop: 10 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 460 }}>
            <thead>
              <tr style={{ textAlign: "left", color: MUTED }}>
                <th style={{ padding: "6px 8px 6px 0", fontWeight: 500 }}>Name</th>
                <th style={{ padding: 6, fontWeight: 500 }}>Trades</th>
                <th style={{ padding: 6, fontWeight: 500 }}>Win %</th>
                <th style={{ padding: 6, fontWeight: 500 }}>Net P&amp;L</th>
                <th style={{ padding: 6, fontWeight: 500 }}>Avg per trade</th>
                <th style={{ padding: 6, fontWeight: 500 }}>Profit factor</th>
              </tr>
            </thead>
            <tbody>
              {props.rows.map((g) => (
                <tr key={g.key} style={{ borderTop: "1px solid " + BORDER, color: INK }}>
                  <td style={{ padding: "8px 8px 8px 0" }}>
                    {g.key}
                    {g.n < MIN_SAMPLE ? <span style={{ marginLeft: 6, fontSize: 11, color: "#B54708", background: "#FFFAEB", borderRadius: 6, padding: "2px 6px" }}>low sample</span> : null}
                  </td>
                  <td style={{ padding: 8 }}>{g.n}</td>
                  <td style={{ padding: 8 }}>{g.winRate}%</td>
                  <td style={{ padding: 8, color: tone(g.netPnl), fontWeight: 600 }}>{money(g.netPnl, true)}</td>
                  <td style={{ padding: 8, color: tone(g.avgPnl) }}>{money(g.avgPnl, true)}</td>
                  <td style={{ padding: 8 }}>{g.profitFactor === null ? "-" : g.profitFactor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat(props: { label: string; value: string; color?: string }) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 14 }}>
      <div style={{ fontSize: 13, color: MUTED }}>{props.label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: props.color ?? INK, marginTop: 4 }}>{props.value}</div>
    </div>
  );
}

export default function AnalysePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [range, setRange] = useState<RangeKey>("all");

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      const all: Row[] = [];
      let from = 0;
      const pageSize = 1000;
      while (true) {
        const res = await supabase
          .from("trades")
          .select("id,trade_date,instrument,market_type,direction,followed_plan,net_pnl,trading_strategies(name),trade_mistakes(label)")
          .order("trade_date", { ascending: true })
          .order("created_at", { ascending: true })
          .range(from, from + pageSize - 1);
        if (res.error) {
          setError("Could not load trades: " + res.error.message);
          break;
        }
        const data = (res.data ?? []) as Record<string, unknown>[];
        for (const r of data) {
          const st = r.trading_strategies as { name?: string } | { name?: string }[] | null;
          const stratName = Array.isArray(st) ? st[0]?.name ?? null : st?.name ?? null;
          const ms = (r.trade_mistakes ?? []) as { label: string }[];
          all.push({
            id: String(r.id),
            trade_date: String(r.trade_date),
            instrument: String(r.instrument),
            market_type: String(r.market_type),
            direction: String(r.direction),
            followed_plan: r.followed_plan === true ? true : r.followed_plan === false ? false : null,
            net_pnl: numOrNull(r.net_pnl) ?? 0,
            strategy: stratName,
            mistakes: ms.map((m) => m.label),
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

  const filtered = useMemo(() => {
    const r = rangeFor(range, new Date());
    return filterByRange(rows, r.from, r.to);
  }, [rows, range]);

  const a = useMemo(() => analyse(filtered), [filtered]);
  const s = useMemo(() => computeStats(filtered.map((t) => ({ trade_date: t.trade_date, net_pnl: t.net_pnl, r_multiple: null }))), [filtered]);

  if (loading) return <main style={{ padding: 20, color: MUTED }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h1 style={{ fontSize: 24, color: INK, margin: 0 }}>Analyse</h1>
        <a href="/dashboard" style={{ color: GREEN, fontSize: 15 }}>← Dashboard</a>
      </div>
      {error ? <p style={{ color: RED }}>{error}</p> : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "14px 0" }}>
        {RANGES.map((r) => {
          const on = r.key === range;
          return (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid " + (on ? GREEN : BORDER), background: on ? "#E8F6EF" : "#FFFFFF", color: on ? GREEN : INK, fontSize: 14, cursor: "pointer" }}
            >
              {r.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 20, color: MUTED }}>
          There are no trades in this period. Pick another period or <a href="/trades/new" style={{ color: GREEN }}>add a trade</a>.
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 14 }}>
            <Stat label="Total trades" value={String(s.total)} />
            <Stat label="Max drawdown" value={money(s.maxDrawdown)} color={s.maxDrawdown > 0 ? RED : INK} />
            <Stat label="Longest win streak" value={s.longestWinStreak + " trades"} color={GREEN} />
            <Stat label="Longest loss streak" value={s.longestLossStreak + " trades"} color={RED} />
            <Stat label="Avg win" value={s.avgWin === null ? "-" : money(s.avgWin)} color={GREEN} />
            <Stat label="Avg loss" value={s.avgLoss === null ? "-" : money(s.avgLoss)} color={RED} />
            <Stat label="Best trade" value={s.bestTrade === null ? "-" : money(s.bestTrade, true)} color={GREEN} />
            <Stat label="Worst trade" value={s.worstTrade === null ? "-" : money(s.worstTrade, true)} color={RED} />
          </div>

          <p style={{ fontSize: 13, color: MUTED, margin: "0 0 14px" }}>
            These tables only summarise your own trades. Groups with fewer than {MIN_SAMPLE} trades are marked &quot;low sample&quot;, so do not draw conclusions from them. They show what happened, not why it happened.
          </p>

          <Table title="By strategy" rows={a.strategy} empty="No data." />
          <Table title="Followed plan or not" hint="Only trades where you answered this question." rows={a.plan} empty="No trade has an answer to 'Did you follow your plan?'." />
          <Table title="Mistakes" hint="A trade can have several mistakes. It is counted once under each." rows={a.mistake} empty="No trade has a mistake tag." />
          <Table title="By weekday" rows={a.weekday} empty="No data." />
          <Table title="By instrument" rows={a.instrument} empty="No data." />
          <Table title="By market" rows={a.market} empty="No data." />
          <Table title="Long vs Short" rows={a.direction} empty="No data." />
        </>
      )}
    </main>
  );
}
