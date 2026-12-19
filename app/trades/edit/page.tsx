"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const box = { width: "100%", padding: 12, marginBottom: 12, border: "1px solid #E5E7EB", borderRadius: 10, fontSize: 16, boxSizing: "border-box" as const, background: "#fff" };
const btn = { width: "100%", padding: 12, marginBottom: 10, borderRadius: 10, border: "none", fontSize: 16, cursor: "pointer", background: "#16A36A", color: "#fff" };
const label = { display: "block", marginBottom: 4, color: "#667085", fontSize: 14 };

function num(s: string): number | null {
  const t = s.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

function txt(v: unknown): string {
  return v === null || v === undefined ? "" : String(v);
}

export default function EditTrade() {
  const [id, setId] = useState("");
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [instrument, setInstrument] = useState("");
  const [market, setMarket] = useState("indian_options");
  const [direction, setDirection] = useState("long");
  const [tradeDate, setTradeDate] = useState("");
  const [entry, setEntry] = useState("");
  const [exit, setExit] = useState("");
  const [gross, setGross] = useState("");
  const [brokerage, setBrokerage] = useState("0");
  const [fees, setFees] = useState("0");
  const [risk, setRisk] = useState("");

  useEffect(() => {
    const tradeId = new URLSearchParams(window.location.search).get("id") ?? "";
    setId(tradeId);
    getSupabase().auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login";
        return;
      }
      if (!tradeId) {
        setMsg("Trade ka id nahi mila. /trades se Edit dabao.");
        setReady(true);
        return;
      }
      const res = await getSupabase().from("trades").select("*").eq("id", tradeId).maybeSingle();
      if (res.error || !res.data) {
        setMsg("Trade nahi mila" + (res.error ? ": " + res.error.message : "."));
        setReady(true);
        return;
      }
      const t = res.data;
      setInstrument(txt(t.instrument));
      setMarket(txt(t.market_type));
      setDirection(txt(t.direction));
      setTradeDate(txt(t.trade_date));
      setEntry(txt(t.entry_price));
      setExit(txt(t.exit_price));
      setGross(txt(t.gross_pnl));
      setBrokerage(txt(t.brokerage));
      setFees(txt(t.fees));
      setRisk(txt(t.risk_amount));
      setReady(true);
    });
  }, []);

  async function save() {
    setMsg("");
    const entryN = num(entry);
    const exitN = num(exit);
    const grossN = num(gross);
    const brokerageN = num(brokerage) ?? 0;
    const feesN = num(fees) ?? 0;
    const riskN = num(risk);

    if (instrument.trim() === "") return setMsg("Instrument ka naam daalo.");
    if (entryN === null || Number.isNaN(entryN)) return setMsg("Entry price number mein daalo.");
    if (grossN === null || Number.isNaN(grossN)) return setMsg("P&L number mein daalo. Loss ho to minus lagao.");
    if ([exitN, brokerageN, feesN, riskN].some((v) => v !== null && Number.isNaN(v))) return setMsg("Kisi box mein number galat hai.");

    const net = grossN - brokerageN - feesN;
    const rMultiple = riskN !== null && riskN > 0 ? Math.round((net / riskN) * 10000) / 10000 : null;

    setBusy(true);
    const { error } = await getSupabase()
      .from("trades")
      .update({
        instrument: instrument.trim().toUpperCase(),
        market_type: market,
        direction,
        trade_date: tradeDate,
        entry_price: entryN,
        exit_price: exitN,
        gross_pnl: grossN,
        brokerage: brokerageN,
        fees: feesN,
        risk_amount: riskN,
        r_multiple: rMultiple,
      })
      .eq("id", id);
    setBusy(false);

    if (error) {
      setMsg("Save nahi hua: " + error.message);
      return;
    }
    window.location.href = "/trades";
  }

  if (!ready) return <main style={{ padding: 24 }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 480, margin: "5vh auto", padding: 24 }}>
      <p><a href="/trades">← Trades</a></p>
      <h1>Edit trade</h1>

      <label style={label}>Instrument</label>
      <input style={box} value={instrument} onChange={(e) => setInstrument(e.target.value)} />

      <label style={label}>Market</label>
      <select style={box} value={market} onChange={(e) => setMarket(e.target.value)}>
        <option value="indian_equity">Indian Equity</option>
        <option value="indian_futures">Indian Futures</option>
        <option value="indian_options">Indian Options</option>
        <option value="forex">Forex</option>
        <option value="intl_stocks">International Stocks</option>
        <option value="crypto">Crypto</option>
        <option value="commodities">Commodities</option>
      </select>

      <label style={label}>Direction</label>
      <select style={box} value={direction} onChange={(e) => setDirection(e.target.value)}>
        <option value="long">Long (buy)</option>
        <option value="short">Short (sell)</option>
      </select>

      <label style={label}>Date</label>
      <input style={box} type="date" value={tradeDate} onChange={(e) => setTradeDate(e.target.value)} />

      <label style={label}>Entry price</label>
      <input style={box} inputMode="decimal" value={entry} onChange={(e) => setEntry(e.target.value)} />

      <label style={label}>Exit price (optional)</label>
      <input style={box} inputMode="decimal" value={exit} onChange={(e) => setExit(e.target.value)} />

      <label style={label}>P&L before charges (loss ho to -500 jaise)</label>
      <input style={box} inputMode="decimal" value={gross} onChange={(e) => setGross(e.target.value)} />

      <label style={label}>Brokerage</label>
      <input style={box} inputMode="decimal" value={brokerage} onChange={(e) => setBrokerage(e.target.value)} />

      <label style={label}>Other fees and taxes</label>
      <input style={box} inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} />

      <label style={label}>Risk amount (optional)</label>
      <input style={box} inputMode="decimal" value={risk} onChange={(e) => setRisk(e.target.value)} />

      <button type="button" style={btn} disabled={busy || !id} onClick={save}>Save changes</button>

      {msg && <p style={{ color: "#667085" }}>{msg}</p>}
    </main>
  );
}
