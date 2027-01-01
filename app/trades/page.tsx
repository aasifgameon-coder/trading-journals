"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { resolveJournal } from "@/lib/journal";
import { plannedRR, formatRR, round2 } from "@/lib/stats";
import PageShell from "@/components/PageShell";
import Icon from "@/components/Icon";

type Row = {
  id: string;
  trade_date: string;
  instrument: string;
  direction: string;
  net_pnl: number;
  rr: number | null;
};

function money(n: number, sign = false): string {
  const abs = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (n < 0) return "-₹" + abs;
  return (sign && n > 0 ? "+" : "") + "₹" + abs;
}

function dayName(d: string): string {
  const p = d.split("-");
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return names[new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getDay()];
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export default function TradesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busyId, setBusyId] = useState("");
  const [q, setQ] = useState("");
  const [result, setResult] = useState("all");
  const [side, setSide] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  async function load() {
    const supabase = getSupabase();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      window.location.href = "/login";
      return;
    }
    const journal = await resolveJournal(supabase, u.user.id);
    const all: Row[] = [];
    let from = 0;
    const pageSize = 1000;
    while (true) {
      const res = await supabase
        .from("trades")
        .select("id,trade_date,instrument,direction,entry_price,stop_loss,take_profit,net_pnl")
        .eq("journal", journal)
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

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (needle && !r.instrument.toLowerCase().includes(needle)) return false;
      if (result === "win" && !(r.net_pnl > 0)) return false;
      if (result === "loss" && !(r.net_pnl < 0)) return false;
      if (side !== "all" && r.direction !== side) return false;
      if (fromDate && r.trade_date < fromDate) return false;
      if (toDate && r.trade_date > toDate) return false;
      return true;
    });
  }, [rows, q, result, side, fromDate, toDate]);

  const filtering = q.trim() !== "" || result !== "all" || side !== "all" || fromDate !== "" || toDate !== "";
  const total = useMemo(() => round2(shown.reduce((s, r) => s + r.net_pnl, 0)), [shown]);

  function clearFilters() {
    setQ("");
    setResult("all");
    setSide("all");
    setFromDate("");
    setToDate("");
  }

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

  if (loading) return <PageShell active="trades"><p className="muted">Loading...</p></PageShell>;

  return (
    <PageShell active="trades">
      <div className="page-head rise">
        <div>
          <h1>All trades</h1>
          <p>
            {filtering ? shown.length + " of " + rows.length : rows.length} trades · Total net P&amp;L:{" "}
            <b className={"num " + (total > 0 ? "pos" : total < 0 ? "neg" : "")}>{money(total, true)}</b>
          </p>
        </div>
        <a href="/trades/new" className="btn btn-primary"><Icon name="plus" size={18} />Add trade</a>
      </div>

      {error ? <p className="neg">{error}</p> : null}

      {rows.length > 0 ? (
        <div className="card rise" style={{ marginBottom: 14, padding: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
            <div style={{ gridColumn: "span 2", minWidth: 0 }}>
              <label className="fl">Search instrument</label>
              <input className="f" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. NIFTY, EURUSD" />
            </div>
            <div>
              <label className="fl">Result</label>
              <select className="f" value={result} onChange={(e) => setResult(e.target.value)}>
                <option value="all">All</option>
                <option value="win">Wins</option>
                <option value="loss">Losses</option>
              </select>
            </div>
            <div>
              <label className="fl">Side</label>
              <select className="f" value={side} onChange={(e) => setSide(e.target.value)}>
                <option value="all">All</option>
                <option value="long">Long</option>
                <option value="short">Short</option>
              </select>
            </div>
            <div>
              <label className="fl">From</label>
              <input className="f" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div>
              <label className="fl">To</label>
              <input className="f" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
          {filtering ? (
            <div style={{ marginTop: 10 }}>
              <button type="button" className="btn btn-sm" onClick={clearFilters}>Clear filters</button>
            </div>
          ) : null}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="card rise" style={{ textAlign: "center", padding: 32 }}>
          <p className="muted" style={{ margin: "0 0 14px" }}>No trades yet.</p>
          <a href="/trades/new" className="btn btn-primary"><Icon name="plus" size={18} />Add your first trade</a>
        </div>
      ) : shown.length === 0 ? (
        <div className="card rise" style={{ textAlign: "center", padding: 28 }}>
          <p className="muted" style={{ margin: "0 0 12px" }}>No trades match these filters.</p>
          <button type="button" className="btn btn-sm" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <div className="card rise" style={{ padding: 8 }}>
          <div style={{ overflowX: "auto" }}>
            <table className="t" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Day</th>
                  <th>Instrument</th>
                  <th>Side</th>
                  <th>Planned R:R</th>
                  <th className="r">Net P&amp;L</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id}>
                    <td className="muted">{r.trade_date}</td>
                    <td>{dayName(r.trade_date)}</td>
                    <td style={{ fontWeight: 700 }}>{r.instrument}</td>
                    <td><span className={"tag " + (r.direction === "short" ? "short" : "long")}>{r.direction === "short" ? "Short" : "Long"}</span></td>
                    <td className="num">{formatRR(r.rr)}</td>
                    <td className={"r num " + (r.net_pnl > 0 ? "pos" : r.net_pnl < 0 ? "neg" : "")} style={{ fontWeight: 700 }}>{money(r.net_pnl, true)}</td>
                    <td className="r" style={{ whiteSpace: "nowrap" }}>
                      <a href={"/trades/edit?id=" + r.id} className="btn btn-sm">Edit</a>{" "}
                      <a href={"/trades/shots?id=" + r.id} className="btn btn-sm">Screenshots</a>{" "}
                      <button type="button" className="btn btn-sm" style={{ color: "var(--loss)" }} disabled={busyId === r.id} onClick={() => remove(r)}>
                        {busyId === r.id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PageShell>
  );
}
