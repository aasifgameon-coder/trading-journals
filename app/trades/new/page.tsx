"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Account = { id: string; name: string };

const box = { width: "100%", padding: 12, marginBottom: 12, border: "1px solid #E5E7EB", borderRadius: 10, fontSize: 16, boxSizing: "border-box" as const, background: "#fff" };
const btn = { width: "100%", padding: 12, marginBottom: 10, borderRadius: 10, border: "none", fontSize: 16, cursor: "pointer", background: "#16A36A", color: "#fff" };
const label = { display: "block", marginBottom: 4, color: "#667085", fontSize: 14 };

function num(s: string): number | null {
  const t = s.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

export default function NewTrade() {
  const [userId, setUserId] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [accName, setAccName] = useState("Main account");
  const [accBalance, setAccBalance] = useState("0");

  const [instrument, setInstrument] = useState("");
  const [market, setMarket] = useState("indian_options");
  const [direction, setDirection] = useState("long");
  const [tradeDate, setTradeDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [entry, setEntry] = useState("");
  const [exit, setExit] = useState("");
  const [gross, setGross] = useState("");
  const [brokerage, setBrokerage] = useState("0");
  const [fees, setFees] = useState("0");
  const [risk, setRisk] = useState("");

  async function loadAccounts() {
    const { data, error } = await getSupabase().from("trading_accounts").select("id,name").order("created_at");
    if (error) {
      setMsg("Accounts load nahi hue: " + error.message);
      return;
    }
    const list = (data ?? []) as Account[];
    setAccounts(list);
    if (list.length > 0) setAccountId((cur) => cur || list[0].id);
  }

  useEffect(() => {
    getSupabase().auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login";
        return;
      }
      setUserId(data.user.id);
      await loadAccounts();
      setReady(true);
    });
  }, []);

  async function createAccount() {
    setMsg("");
    const bal = num(accBalance);
    if (accName.trim() === "" || bal === null || Number.isNaN(bal)) {
      setMsg("Account ka naam aur starting balance (number) daalo.");
      return;
    }
    setBusy(true);
    const { error } = await getSupabase().from("trading_accounts").insert({
      user_id: userId,
      name: accName.trim(),
      starting_balance: bal,
      is_default: accounts.length === 0,
    });
    setBusy(false);
    if (error) {
      setMsg("Account nahi bana: " + error.message);
      return;
    }
    await loadAccounts();
    setMsg("Account ban gaya.");
  }

  async function saveTrade() {
    setMsg("");
    const entryN = num(entry);
    const exitN = num(exit);
    const grossN = num(gross);
    const brokerageN = num(brokerage) ?? 0;
    const feesN = num(fees) ?? 0;
    const riskN = num(risk);

    if (instrument.trim() === "") return setMsg("Instrument ka naam daalo (jaise NIFTY).");
    if (entryN === null || Number.isNaN(entryN)) return setMsg("Entry price number mein daalo.");
    if (grossN === null || Number.isNaN(grossN)) return setMsg("P&L (kharcha hatane se pehle) number mein daalo. Loss ho to minus lagao, jaise -500.");
    if ([exitN, brokerageN, feesN, riskN].some((v) => v !== null && Number.isNaN(v))) return setMsg("Kisi box mein number galat hai.");
    if (!accountId) return setMsg("Pehle trading account banao.");

    const net = grossN - brokerageN - feesN;
    const rMultiple = riskN !== null && riskN > 0 ? Math.round((net / riskN) * 10000) / 10000 : null;

    setBusy(true);
    const { error } = await getSupabase().from("trades").insert({
      user_id: userId,
      account_id: accountId,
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
    });
    setBusy(false);

    if (error) {
      if (error.message.includes("FREE_LIMIT_REACHED")) setMsg("Free plan mein is mahine ke 30 trades poore ho gaye.");
      else setMsg("Trade save nahi hua: " + error.message);
      return;
    }
    setMsg("Trade save ho gaya. Naya trade daal sakte ho.");
    setInstrument("");
    setEntry("");
    setExit("");
    setGross("");
    setRisk("");
  }

  if (!ready) return <main style={{ padding: 24 }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 480, margin: "5vh auto", padding: 24 }}>
      <p><a href="/dashboard">← Dashboard</a></p>
      <h1>Add trade</h1>

      {accounts.length === 0 ? (
        <section>
          <p>Pehle apna trading account banao.</p>
          <label style={label}>Account ka naam</label>
          <input style={box} value={accName} onChange={(e) => setAccName(e.target.value)} />
          <label style={label}>Starting balance (₹)</label>
          <input style={box} inputMode="decimal" value={accBalance} onChange={(e) => setAccBalance(e.target.value)} />
          <button type="button" style={btn} disabled={busy} onClick={createAccount}>Account banao</button>
        </section>
      ) : (
        <section>
          {accounts.length > 1 && (
            <>
              <label style={label}>Account</label>
              <select style={box} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </>
          )}

          <label style={label}>Instrument (jaise NIFTY, EURUSD, RELIANCE)</label>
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

          <label style={label}>Risk amount (optional, R-multiple ke liye)</label>
          <input style={box} inputMode="decimal" value={risk} onChange={(e) => setRisk(e.target.value)} />

          <button type="button" style={btn} disabled={busy} onClick={saveTrade}>Save trade</button>
        </section>
      )}

      {msg && <p style={{ color: "#667085" }}>{msg}</p>}
    </main>
  );
}
