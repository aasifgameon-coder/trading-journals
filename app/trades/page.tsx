"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { plannedRR, formatRR, round2 } from "@/lib/stats";

type Row = {
  id: string;
  trade_date: string;
  instrument: string;
  direction: string;
  net_pnl: number;
  rr: number | null;
};

const GREEN = "#0B7A4B";
const RED = "#DC2626";
const INK = "#182230";
const MUTED = "#667085";
const BORDER = "#E5E7EB";

function money(n: number, sign = false): string {
  const abs = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (n < 0) return "-₹" + abs;
  return (sign && n > 0 ? "+" : "") + "₹" + abs;
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const linkBtn: React.CSSProperties = { padding: "6px 10px", borderRadius: 8, border: "1px solid " + BORDER, background: "#FFFFFF", color: INK, fontSize: 13, textDecoration: "none", cursor: "pointer" };

export default function TradesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busyId, setBusyId] = useState("");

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
        .select("id,trade_date,instrument,direction,entry_price,stop_loss,take_profit,net_pnl")
        .order("trade_date", { ascending: false })
        .order("created_at", { ascending: false })
        .range(from, from + pageSize - 1);
      if (res.error) {
        setError("Could not load trades: " + res.error.message);
        break;
      }
      const data = (res.data ?? []) as Record<string, unknown>[];
      for (const r of data) {
        all.push({
          id: String(r.id),
          trade_date: String(r.trade_date),
          instrument: String(r.instrument),
          direction: String(r.direction),
          net_pnl: numOrNull(r.net_pnl) ?? 0,
          rr: plannedRR(String(r.direction), numOrNull(r.entry_price), numOrNull(r.stop_loss), numOrNull(r.take_profit)),
        });
      }
      if (data.length < pageSize) break;
      from += pageSize;
    }
    setRows(all);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const total = useMemo(() => round2(rows.reduce((s, r) => s + r.net_pnl, 0)), [rows]);

  async function remove(row: Row) {
    if (!window.confirm("Delete this " + row.instrument + " trade? Its notes and screenshots will be deleted too. This cannot be undone.")) return;
    setBusyId(row.id);
    setError("");
    const supabase = getSupabase();

    const shots = await supabase.from("trade_screenshots").select("storage_path").eq("trade_id", row.id);
    if (shots.error) {
      setBusyId("");
      return setError("Could not check screenshots: " + shots.error.message);
    }
    const paths = ((shots.data ?? []) as { storage_path: string }[]).map((s) => s.storage_path);
    if (paths.length > 0) {
      const rem = await supabase.storage.from("screenshots").remove(paths);
      if (rem.error) {
        setBusyId("");
        return setError("Could not delete screenshots: " + rem.error.message);
      }
    }

    const del = await supabase.from("trades").delete().eq("id", row.id);
    setBusyId("");
    if (del.error) return setError("Could not delete trade: " + del.error.message);
    setRows((cur) => cur.filter((r) => r.id !== row.id));
  }

  if (loading) return <main style={{ padding: 20, color: MUTED }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h1 style={{ fontSize: 24, color: INK, margin: 0 }}>All trades</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <a href="/dashboard" style={linkBtn}>Dashboard</a>
          <a href="/trades/new" style={{ ...linkBtn, background: GREEN, color: "#FFFFFF", border: "1px solid " + GREEN }}>Add trade</a>
        </div>
      </div>

      {error ? <p style={{ color: RED }}>{error}</p> : null}

      <p style={{ color: MUTED, fontSize: 14 }}>
        {rows.length} trades · Total net P&amp;L: <b style={{ color: total > 0 ? GREEN : total < 0 ? RED : INK }}>{money(total, true)}</b>
      </p>

      {rows.length === 0 ? (
        <div style={{ background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 20, color: MUTED }}>
          No trades yet. <a href="/trades/new" style={{ color: GREEN }}>Add your first trade</a>.
        </div>
      ) : (
        <div style={{ background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 8, overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 620, borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: "left", color: MUTED }}>
                <th style={{ padding: 8, fontWeight: 500 }}>Date</th>
                <th style={{ padding: 8, fontWeight: 500 }}>Instrument</th>
                <th style={{ padding: 8, fontWeight: 500 }}>Side</th>
                <th style={{ padding: 8, fontWeight: 500 }}>Planned R:R</th>
                <th style={{ padding: 8, fontWeight: 500, textAlign: "right" }}>Net P&amp;L</th>
                <th style={{ padding: 8 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderTop: "1px solid " + BORDER, color: INK }}>
                  <td style={{ padding: 8, color: MUTED }}>{r.trade_date}</td>
                  <td style={{ padding: 8, fontWeight: 600 }}>{r.instrument}</td>
                  <td style={{ padding: 8 }}>{r.direction === "short" ? "Short" : "Long"}</td>
                  <td style={{ padding: 8 }}>{formatRR(r.rr)}</td>
                  <td style={{ padding: 8, textAlign: "right", fontWeight: 600, color: r.net_pnl > 0 ? GREEN : r.net_pnl < 0 ? RED : INK }}>{money(r.net_pnl, true)}</td>
                  <td style={{ padding: 8, whiteSpace: "nowrap", textAlign: "right" }}>
                    <a href={"/trades/edit?id=" + r.id} style={linkBtn}>Edit</a>{" "}
                    <a href={"/trades/shots?id=" + r.id} style={linkBtn}>Screenshots</a>{" "}
                    <button type="button" style={{ ...linkBtn, color: RED }} disabled={busyId === r.id} onClick={() => remove(r)}>
                      {busyId === r.id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
