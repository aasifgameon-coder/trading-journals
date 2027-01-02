"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { resolveJournal } from "@/lib/journal";
import PageShell from "@/components/PageShell";

type T = { id: string; trade_date: string; instrument: string; direction: string; net_pnl: number };
type Day = { pnl: number; n: number; wins: number };

function money(n: number, sign = false): string {
  const abs = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  if (n < 0) return "-₹" + abs;
  return (sign && n > 0 ? "+" : "") + "₹" + abs;
}

function short(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "+";
  if (a >= 100000) return sign + (a / 100000).toFixed(1).replace(/\.0$/, "") + "L";
  if (a >= 1000) return sign + (a / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return sign + Math.round(a);
}

function key(y: number, m: number, d: number): string {
  return y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
}

export default function CalendarPage() {
  const now = new Date();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trades, setTrades] = useState<T[]>([]);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [picked, setPicked] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      const journal = await resolveJournal(supabase, u.user.id);
      const all: T[] = [];
      for (let from = 0; from < 100000; from += 1000) {
        const res = await supabase.from("trades").select("id,trade_date,instrument,direction,net_pnl").eq("journal", journal).order("trade_date", { ascending: true }).range(from, from + 999);
        if (res.error) {
          setError("Could not load trades: " + res.error.message);
          break;
        }
        const data = (res.data ?? []) as Record<string, unknown>[];
        for (const r of data) {
          all.push({ id: String(r.id), trade_date: String(r.trade_date), instrument: String(r.instrument), direction: String(r.direction), net_pnl: Number(r.net_pnl ?? 0) || 0 });
        }
        if (data.length < 1000) break;
      }
      setTrades(all);
      setLoading(false);
    }
    load();
  }, []);

  const days = useMemo(() => {
    const map: Record<string, Day> = {};
    for (const t of trades) {
      const d = map[t.trade_date] || { pnl: 0, n: 0, wins: 0 };
      d.pnl += t.net_pnl;
      d.n += 1;
      if (t.net_pnl > 0) d.wins += 1;
      map[t.trade_date] = d;
    }
    return map;
  }, [trades]);

  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= count; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  let net = 0;
  let active = 0;
  let green = 0;
  let red = 0;
  let maxAbs = 1;
  let best = -Infinity;
  let worst = Infinity;
  const weeks: { label: string; pnl: number; n: number }[] = [];
  for (let w = 0; w < cells.length / 7; w++) {
    let wp = 0;
    let wn = 0;
    let firstDay = 0;
    let lastDay = 0;
    for (let i = 0; i < 7; i++) {
      const d = cells[w * 7 + i];
      if (!d) continue;
      if (!firstDay) firstDay = d;
      lastDay = d;
      const info = days[key(year, month, d)];
      if (info) {
        wp += info.pnl;
        wn += info.n;
      }
    }
    weeks.push({ label: "Week " + (w + 1) + " (" + firstDay + "-" + lastDay + ")", pnl: wp, n: wn });
  }
  for (let d = 1; d <= count; d++) {
    const info = days[key(year, month, d)];
    if (!info) continue;
    net += info.pnl;
    active += 1;
    if (info.pnl > 0) green += 1;
    if (info.pnl < 0) red += 1;
    if (Math.abs(info.pnl) > maxAbs) maxAbs = Math.abs(info.pnl);
    if (info.pnl > best) best = info.pnl;
    if (info.pnl < worst) worst = info.pnl;
  }

  function go(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setPicked("");
  }

  const title = first.toLocaleString("en-IN", { month: "long", year: "numeric" });
  const todayKey = key(now.getFullYear(), now.getMonth(), now.getDate());
  const dayTrades = picked ? trades.filter((t) => t.trade_date === picked) : [];
  const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  if (loading) return <PageShell active="calendar"><p className="muted">Loading...</p></PageShell>;

  return (
    <PageShell active="calendar">
      <div className="page-head rise">
        <div>
          <h1>Calendar</h1>
          <p>Your profit and loss for every day. Tap a day to see its trades.</p>
        </div>
      </div>
      {error ? <p className="neg">{error}</p> : null}

      <div className="card rise" style={{ padding: 16, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => go(-1)} aria-label="Previous month">‹</button>
            <b style={{ fontSize: 18, minWidth: 150, textAlign: "center" }}>{title}</b>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => go(1)} aria-label="Next month">›</button>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth()); setPicked(""); }}>This month</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 10, marginBottom: 14 }}>
          <div><div className="muted" style={{ fontSize: 12.5 }}>Month P&amp;L</div><b className={"num " + (net > 0 ? "pos" : net < 0 ? "neg" : "")} style={{ fontSize: 18 }}>{money(net, true)}</b></div>
          <div><div className="muted" style={{ fontSize: 12.5 }}>Trading days</div><b className="num" style={{ fontSize: 18 }}>{active}</b></div>
          <div><div className="muted" style={{ fontSize: 12.5 }}>Green / Red days</div><b className="num" style={{ fontSize: 18 }}>{green} / {red}</b></div>
          <div><div className="muted" style={{ fontSize: 12.5 }}>Best day</div><b className="num pos" style={{ fontSize: 18 }}>{active ? money(best, true) : "-"}</b></div>
          <div><div className="muted" style={{ fontSize: 12.5 }}>Worst day</div><b className="num neg" style={{ fontSize: 18 }}>{active ? money(worst, true) : "-"}</b></div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
          {names.map((n) => (
            <div key={n} className="muted" style={{ fontSize: 12, textAlign: "center", padding: "2px 0", fontWeight: 600 }}>{n}</div>
          ))}
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const k = key(year, month, d);
            const info = days[k];
            const alpha = info ? 0.14 + 0.4 * Math.min(1, Math.abs(info.pnl) / maxAbs) : 0;
            const bg = info ? (info.pnl > 0 ? "rgba(18,168,116," + alpha + ")" : info.pnl < 0 ? "rgba(220,38,38," + alpha + ")" : "var(--soft)") : "transparent";
            const sel = picked === k;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setPicked(sel ? "" : k)}
                style={{ minHeight: 66, padding: "5px 4px", borderRadius: 10, border: sel ? "2px solid var(--brand)" : k === todayKey ? "1.5px solid var(--ink)" : "1px solid var(--line)", background: bg, textAlign: "center", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", font: "inherit", color: "var(--ink)" }}
              >
                <span style={{ fontSize: 12, alignSelf: "flex-start", color: "var(--muted)" }}>{d}</span>
                {info ? (
                  <span>
                    <b className="num" style={{ display: "block", fontSize: 13, color: info.pnl >= 0 ? "#0B7A4B" : "#B42318" }}>{short(info.pnl)}</b>
                    <span style={{ fontSize: 11, color: "var(--muted)" }}>{info.n} {info.n === 1 ? "trade" : "trades"}</span>
                  </span>
                ) : <span />}
              </button>
            );
          })}
        </div>
      </div>

      {picked ? (
        <div className="card rise" style={{ padding: 16, marginBottom: 14 }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 17 }}>{picked}</h2>
          {dayTrades.length === 0 ? <p className="muted" style={{ margin: 0 }}>No trades on this day.</p> : null}
          {dayTrades.map((t) => (
            <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: "1px solid var(--line)", fontSize: 14 }}>
              <span><b>{t.instrument}</b> <span className="muted">{t.direction}</span></span>
              <b className={"num " + (t.net_pnl > 0 ? "pos" : t.net_pnl < 0 ? "neg" : "")}>{money(t.net_pnl, true)}</b>
            </div>
          ))}
        </div>
      ) : null}

      <div className="card rise" style={{ padding: 16 }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 17 }}>Weekly totals</h2>
        {weeks.map((w, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: i ? "1px solid var(--line)" : "none", fontSize: 14 }}>
            <span>{w.label} <span className="muted">· {w.n} {w.n === 1 ? "trade" : "trades"}</span></span>
            <b className={"num " + (w.pnl > 0 ? "pos" : w.pnl < 0 ? "neg" : "")}>{w.n ? money(w.pnl, true) : "-"}</b>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
