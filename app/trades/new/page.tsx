"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Account = { id: string; name: string };

const box = { width: "100%", padding: 12, marginBottom: 12, border: "1px solid #E5E7EB", borderRadius: 10, fontSize: 16, boxSizing: "border-box" as const, background: "#fff" };
const btn = { width: "100%", padding: 12, marginBottom: 10, borderRadius: 10, border: "none", fontSize: 16, cursor: "pointer", background: "#16A36A", color: "#fff" };
const label = { display: "block", marginBottom: 4, color: "#667085", fontSize: 14 };

const STRATEGIES = [
  "ICT",
  "Smart Money Concepts",
  "Price Action",
  "Breakout",
  "Reversal",
  "Trend Following",
  "Support and Resistance",
  "Scalping",
  "Swing Trading",
  "Options Strategies",
];

const MISTAKES = [
  "Early Entry",
  "Late Entry",
  "Early Exit",
  "Late Exit",
  "Overtrading",
  "Revenge Trading",
  "FOMO",
  "Poor Risk Management",
  "Moved Stop Loss",
  "Emotional Trading",
  "Ignored Confirmation",
  "Other",
];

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

  const [strategy, setStrategy] = useState("");
  const [customStrategy, setCustomStrategy] = useState("");
  const [followed, setFollowed] = useState("");
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [customMistake, setCustomMistake] = useState("");
  const [didRight, setDidRight] = useState("");
  const [wentWrong, setWentWrong] = useState("");
  const [learned, setLearned] = useState("");
  const [improve, setImprove] = useState("");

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

  function toggleMistake(m: string) {
    setMistakes((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  }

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
    const supabase = getSupabase();

    setBusy(true);

    let strategyId: string | null = null;
    const stratName = strategy === "__custom" ? customStrategy.trim() : strategy;
    if (stratName !== "") {
      const sres = await supabase
        .from("trading_strategies")
        .upsert({ user_id: userId, name: stratName, is_custom: !STRATEGIES.includes(stratName) }, { onConflict: "user_id,name" })
        .select("id")
        .single();
      if (sres.error) {
        setBusy(false);
        setMsg("Strategy save nahi hui: " + sres.error.message);
        return;
      }
      strategyId = sres.data.id as string;
    }

    const tres = await supabase
      .from("trades")
      .insert({
        user_id: userId,
        account_id: accountId,
        strategy_id: strategyId,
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
        followed_plan: followed === "" ? null : followed === "yes",
      })
      .select("id")
      .single();

    if (tres.error) {
      setBusy(false);
      if (tres.error.message.includes("FREE_LIMIT_REACHED")) setMsg("Free plan mein is mahine ke 30 trades poore ho gaye.");
      else setMsg("Trade save nahi hua: " + tres.error.message);
      return;
    }
    const tradeId = tres.data.id as string;

    const problems: string[] = [];

    const rows = mistakes.map((m) => ({ trade_id: tradeId, user_id: userId, label: m, is_custom: false }));
    if (customMistake.trim() !== "") rows.push({ trade_id: tradeId, user_id: userId, label: customMistake.trim(), is_custom: true });
    if (rows.length > 0) {
      const mres = await supabase.from("trade_mistakes").insert(rows);
      if (mres.error) problems.push("mistakes: " + mres.error.message);
    }

    if ([didRight, wentWrong, learned, improve].some((t) => t.trim() !== "")) {
      const nres = await supabase.from("trade_notes").insert({
        trade_id: tradeId,
        user_id: userId,
        did_right: didRight.trim() || null,
        went_wrong: wentWrong.trim() || null,
        learned: learned.trim() || null,
        improve: improve.trim() || null,
      });
      if (nres.error) problems.push("notes: " + nres.error.message);
    }

    setBusy(false);
    setMsg(problems.length > 0 ? "Trade save ho gaya, par yeh hissa nahi hua: " + problems.join("; ") : "Trade save ho gaya. Naya trade daal sakte ho.");
    setInstrument("");
    setEntry("");
    setExit("");
    setGross("");
    setRisk("");
    setStrategy("");
    setCustomStrategy("");
    setFollowed("");
    setMistakes([]);
    setCustomMistake("");
    setDidRight("");
    setWentWrong("");
    setLearned("");
    setImprove("");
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

          <h2 style={{ marginTop: 24 }}>Strategy</h2>
          <select style={box} value={strategy} onChange={(e) => setStrategy(e.target.value)}>
            <option value="">Koi nahi</option>
            {STRATEGIES.map((s) => <option key={s} value={s}>{s}</option>)}
            <option value="__custom">Apni strategy likho</option>
          </select>
          {strategy === "__custom" && (
            <input style={box} placeholder="Strategy ka naam" value={customStrategy} onChange={(e) => setCustomStrategy(e.target.value)} />
          )}

          <h2 style={{ marginTop: 24 }}>Discipline</h2>
          <label style={label}>Kya trading plan follow kiya?</label>
          <select style={box} value={followed} onChange={(e) => setFollowed(e.target.value)}>
            <option value="">Batana nahi hai</option>
            <option value="yes">Haan, follow kiya</option>
            <option value="no">Nahi, follow nahi kiya</option>
          </select>

          <label style={label}>Koi galti hui? (jitni ho utni chuno)</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {MISTAKES.map((m) => {
              const on = mistakes.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMistake(m)}
                  style={{ padding: "8px 14px", borderRadius: 999, fontSize: 14, cursor: "pointer", border: "1px solid " + (on ? "#0D7F51" : "#D0D5DD"), background: on ? "#E8F6EF" : "#fff", color: on ? "#0B6B45" : "#475467" }}
                >
                  {m}
                </button>
              );
            })}
          </div>
          <input style={box} placeholder="Apni koi aur galti (optional)" value={customMistake} onChange={(e) => setCustomMistake(e.target.value)} />

          <h2 style={{ marginTop: 24 }}>Notes</h2>
          <label style={label}>Maine kya sahi kiya?</label>
          <textarea style={box} rows={2} value={didRight} onChange={(e) => setDidRight(e.target.value)} />
          <label style={label}>Kya galat gaya?</label>
          <textarea style={box} rows={2} value={wentWrong} onChange={(e) => setWentWrong(e.target.value)} />
          <label style={label}>Maine kya seekha?</label>
          <textarea style={box} rows={2} value={learned} onChange={(e) => setLearned(e.target.value)} />
          <label style={label}>Kya sudhaarna hai?</label>
          <textarea style={box} rows={2} value={improve} onChange={(e) => setImprove(e.target.value)} />

          <button type="button" style={btn} disabled={busy} onClick={saveTrade}>Save trade</button>
        </section>
      )}

      {msg && <p style={{ color: "#667085" }}>{msg}</p>}
    </main>
  );
}
