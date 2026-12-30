"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { plannedRR, formatRR, ymd } from "@/lib/stats";
import PageShell from "@/components/PageShell";
import { getJournal } from "@/lib/journal";
import type { JournalNo } from "@/lib/journal";

const MARKETS: { value: string; label: string }[] = [
  { value: "indian_equity", label: "Indian equity" },
  { value: "indian_futures", label: "Indian futures" },
  { value: "indian_options", label: "Indian options" },
  { value: "forex", label: "Forex" },
  { value: "intl_stocks", label: "International stocks" },
  { value: "crypto", label: "Crypto" },
  { value: "commodities", label: "Commodities" },
];

const PRESET_STRATEGIES = ["Breakout", "Pullback", "Reversal", "Trend following", "Scalping", "Support / Resistance"];
const PRESET_MISTAKES = ["FOMO", "Revenge trade", "Overtrading", "No stop loss", "Moved stop loss", "Early exit", "Late entry", "Oversized position", "Ignored plan"];
const CUSTOM = "__custom__";

function num(s: string): number | null {
  const t = s.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

const card: React.CSSProperties = { background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 16, padding: 18, marginBottom: 14, boxShadow: "var(--shadow)" };
const label: React.CSSProperties = { display: "block", fontSize: 12.5, fontWeight: 600, color: "var(--muted)", marginBottom: 6, marginTop: 12 };
const input: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "11px 13px", border: "1px solid var(--line)", borderRadius: 10, fontSize: 16, fontFamily: "inherit", background: "#FFFFFF", color: "var(--ink)" };
const btn: React.CSSProperties = { padding: "12px 20px", borderRadius: 10, border: "none", background: "var(--brand)", color: "#FFFFFF", fontSize: 16, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const grid2: React.CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 };
const SHOT_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const SHOT_MAX = 5 * 1024 * 1024;

export default function TradeForm({ mode }: { mode: "new" | "edit" }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState("");
  const [tradeId, setTradeId] = useState("");
  const [accounts, setAccounts] = useState<{ id: string; name: string }[]>([]);
  const [strategies, setStrategies] = useState<{ id: string; name: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  const [accName, setAccName] = useState("My account");
  const [accBalance, setAccBalance] = useState("0");

  const [accountId, setAccountId] = useState("");
  const [journal, setJournalNo] = useState<JournalNo>(1);
  const [isPro, setIsPro] = useState(false);
  const [name2, setName2] = useState("");
  const [instrument, setInstrument] = useState("");
  const [market, setMarket] = useState("indian_equity");
  const [direction, setDirection] = useState("long");
  const [date, setDate] = useState(ymd(new Date()));
  const [entry, setEntry] = useState("");
  const [exit, setExit] = useState("");
  const [stop, setStop] = useState("");
  const [target, setTarget] = useState("");
  const [gross, setGross] = useState("");
  const [brokerage, setBrokerage] = useState("");
  const [fees, setFees] = useState("");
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

  const entryN = num(entry);
  const stopN = num(stop);
  const targetN = num(target);
  const rr = plannedRR(direction, entryN, stopN, targetN);

  const stopBad = entryN !== null && stopN !== null && (direction === "short" ? stopN <= entryN : stopN >= entryN);
  const targetBad = entryN !== null && targetN !== null && (direction === "short" ? targetN >= entryN : targetN <= entryN);

  const strategyOptions = useMemo(() => {
    const names = [...PRESET_STRATEGIES];
    for (const s of strategies) if (!names.includes(s.name)) names.push(s.name);
    return names;
  }, [strategies]);

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      setUserId(u.user.id);

      const subRes = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", u.user.id).maybeSingle();
      const sd = subRes.data as { plan: string; expires_at: string | null } | null;
      const roleRes = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      const rd = roleRes.data as { role: string } | null;
      const pro = (!!sd && sd.plan === "pro" && !!sd.expires_at && new Date(sd.expires_at) > new Date()) || (!!rd && rd.role === "admin");
      setIsPro(pro);
      const jRes = await supabase.from("user_profiles").select("second_journal_name").eq("user_id", u.user.id).maybeSingle();
      const jd = jRes.data as { second_journal_name: string | null } | null;
      setName2(jd && jd.second_journal_name ? jd.second_journal_name : "");
      if (mode === "new") setJournalNo(pro ? getJournal() : 1);

      const accRes = await supabase.from("trading_accounts").select("id,name").order("created_at", { ascending: true });
      const accs = (accRes.data ?? []) as { id: string; name: string }[];
      setAccounts(accs);
      if (accs.length > 0) setAccountId(accs[0].id);

      const stRes = await supabase.from("trading_strategies").select("id,name").order("name", { ascending: true });
      const sts = (stRes.data ?? []) as { id: string; name: string }[];
      setStrategies(sts);

      if (mode === "edit") {
        const id = new URLSearchParams(window.location.search).get("id") ?? "";
        setTradeId(id);
        if (!id) {
          setMsg("Trade ID not found. Open it from the Trades list using Edit.");
          setReady(true);
          return;
        }
        const tRes = await supabase.from("trades").select("*").eq("id", id).maybeSingle();
        if (tRes.error || !tRes.data) {
          setMsg("Could not load trade: " + (tRes.error ? tRes.error.message : "not found"));
          setReady(true);
          return;
        }
        const t = tRes.data as Record<string, unknown>;
        const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
        setAccountId(s(t.account_id));
        setJournalNo(Number(t.journal) === 2 ? 2 : 1);
        setInstrument(s(t.instrument));
        setMarket(s(t.market_type));
        setDirection(s(t.direction));
        setDate(s(t.trade_date));
        setEntry(s(t.entry_price));
        setExit(s(t.exit_price));
        setStop(s(t.stop_loss));
        setTarget(s(t.take_profit));
        setGross(s(t.gross_pnl));
        setBrokerage(Number(t.brokerage) === 0 ? "" : s(t.brokerage));
        setFees(Number(t.fees) === 0 ? "" : s(t.fees));
        setRisk(s(t.risk_amount));
        setFollowed(t.followed_plan === true ? "yes" : t.followed_plan === false ? "no" : "");
        const stratName = sts.find((x) => x.id === t.strategy_id)?.name ?? "";
        setStrategy(stratName);

        const mRes = await supabase.from("trade_mistakes").select("label").eq("trade_id", id);
        setMistakes(((mRes.data ?? []) as { label: string }[]).map((m) => m.label));

        const nRes = await supabase.from("trade_notes").select("*").eq("trade_id", id).maybeSingle();
        if (nRes.data) {
          const n = nRes.data as Record<string, unknown>;
          setDidRight(s(n.did_right));
          setWentWrong(s(n.went_wrong));
          setLearned(s(n.learned));
          setImprove(s(n.improve));
        }
      }
      setReady(true);
    }
    load();
  }, [mode]);

  function toggleMistake(m: string) {
    setMistakes((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  }

  function addCustomMistake() {
    const m = customMistake.trim();
    if (!m) return;
    if (!mistakes.includes(m)) setMistakes((cur) => [...cur, m]);
    setCustomMistake("");
  }

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    setMsg("");
    const ok: File[] = [];
    for (const f of picked) {
      if (!SHOT_TYPES[f.type]) {
        setMsg("Only JPG, PNG or WebP images are allowed.");
        continue;
      }
      if (f.size > SHOT_MAX) {
        setMsg("An image is too large. The maximum size is 5 MB.");
        continue;
      }
      ok.push(f);
    }
    setFiles((cur) => [...cur, ...ok].slice(0, 5));
  }

  async function createAccount() {
    setMsg("");
    const bal = num(accBalance);
    if (!accName.trim() || bal === null) {
      setMsg("Enter an account name and a numeric starting balance.");
      return;
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("trading_accounts")
      .insert({ user_id: userId, name: accName.trim(), starting_balance: bal, is_default: true })
      .select("id,name")
      .single();
    if (error || !data) {
      setMsg("Could not create account: " + (error ? error.message : "unknown error"));
      return;
    }
    setAccounts([data as { id: string; name: string }]);
    setAccountId((data as { id: string }).id);
  }

  async function save() {
    setMsg("");
    if (!instrument.trim()) return setMsg("Enter the instrument name.");
    if (entryN === null) return setMsg("Enter a numeric entry price.");
    if (!date) return setMsg("Choose a date.");
    if (!accountId) return setMsg("Create a trading account first.");
    const grossN = num(gross);
    if (gross.trim() !== "" && grossN === null) return setMsg("Gross P&L must be a number.");
    if (stopBad) return setMsg(direction === "short" ? "For a short trade, the stop loss must be ABOVE the entry." : "For a long trade, the stop loss must be BELOW the entry.");
    if (targetBad) return setMsg(direction === "short" ? "For a short trade, the take profit must be BELOW the entry." : "For a long trade, the take profit must be ABOVE the entry.");
    if (stop.trim() !== "" && stopN === null) return setMsg("Stop loss must be a number.");
    if (target.trim() !== "" && targetN === null) return setMsg("Take profit must be a number.");
    const brokerageN = num(brokerage) ?? 0;
    const feesN = num(fees) ?? 0;
    const riskN = num(risk);
    const finalStrategy = (strategy === CUSTOM ? customStrategy : strategy).trim();

    setSaving(true);
    const supabase = getSupabase();

    let strategyId: string | null = null;
    if (finalStrategy) {
      const isCustom = !PRESET_STRATEGIES.includes(finalStrategy);
      const sRes = await supabase
        .from("trading_strategies")
        .upsert({ user_id: userId, name: finalStrategy, is_custom: isCustom }, { onConflict: "user_id,name" })
        .select("id")
        .single();
      if (sRes.error || !sRes.data) {
        setSaving(false);
        return setMsg("Could not save strategy: " + (sRes.error ? sRes.error.message : "unknown"));
      }
      strategyId = (sRes.data as { id: string }).id;
    }

    const net = (grossN ?? 0) - brokerageN - feesN;
    const payload = {
      account_id: accountId,
      journal,
      strategy_id: strategyId,
      instrument: instrument.trim(),
      market_type: market,
      direction,
      trade_date: date,
      entry_price: entryN,
      exit_price: num(exit),
      stop_loss: stopN,
      take_profit: targetN,
      gross_pnl: grossN ?? 0,
      brokerage: brokerageN,
      fees: feesN,
      risk_amount: riskN,
      r_multiple: riskN !== null && riskN > 0 ? round4(net / riskN) : null,
      followed_plan: followed === "yes" ? true : followed === "no" ? false : null,
    };

    let id = tradeId;
    if (mode === "new") {
      const tRes = await supabase.from("trades").insert({ ...payload, user_id: userId }).select("id").single();
      if (tRes.error || !tRes.data) {
        setSaving(false);
        const m = tRes.error ? tRes.error.message : "unknown";
        if (m.includes("JOURNAL2_PRO_ONLY")) return setMsg("The extra journal needs an active Pro plan. Upgrade or renew Pro to add trades to it.");
                if (m.includes("FREE_LIMIT_REACHED")) return setMsg("You have used all 30 trades for this month on the Free plan. Upgrade to Pro for unlimited trades.");
        return setMsg("Could not save trade: " + m);
      }
      id = (tRes.data as { id: string }).id;
    } else {
      const uRes = await supabase.from("trades").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", id);
      if (uRes.error) {
        setSaving(false);
        if (uRes.error.message.includes("JOURNAL2_PRO_ONLY")) return setMsg("This trade is in your extra journal, which needs an active Pro plan. Renew Pro to edit it.");
        return setMsg("Could not update trade: " + uRes.error.message);
      }
      const dRes = await supabase.from("trade_mistakes").delete().eq("trade_id", id);
      if (dRes.error) {
        setSaving(false);
        return setMsg("Could not update mistakes: " + dRes.error.message);
      }
    }

    if (mistakes.length > 0) {
      const rows = mistakes.map((m) => ({ trade_id: id, user_id: userId, label: m, is_custom: !PRESET_MISTAKES.includes(m) }));
      const mRes = await supabase.from("trade_mistakes").insert(rows);
      if (mRes.error) {
        setSaving(false);
        return setMsg("Trade saved, but the mistakes could not be saved: " + mRes.error.message);
      }
    }

    const notes = { did_right: didRight.trim(), went_wrong: wentWrong.trim(), learned: learned.trim(), improve: improve.trim() };
    const hasNotes = Object.values(notes).some((v) => v !== "");
    if (hasNotes) {
      const nRes = await supabase
        .from("trade_notes")
        .upsert({ trade_id: id, user_id: userId, ...notes, updated_at: new Date().toISOString() }, { onConflict: "trade_id" });
      if (nRes.error) {
        setSaving(false);
        return setMsg("Trade saved, but the notes could not be saved: " + nRes.error.message);
      }
    } else if (mode === "edit") {
      await supabase.from("trade_notes").delete().eq("trade_id", id);
    }

    if (mode === "new" && files.length > 0) {
      let failed = "";
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const path = userId + "/" + id + "/" + Date.now() + "-" + i + "." + SHOT_TYPES[f.type];
        const up = await supabase.storage.from("screenshots").upload(path, f, { contentType: f.type, upsert: false });
        if (up.error) {
          failed = "Upload failed: " + up.error.message;
          break;
        }
        const ins = await supabase.from("trade_screenshots").insert({ trade_id: id, user_id: userId, storage_path: path });
        if (ins.error) {
          await supabase.storage.from("screenshots").remove([path]);
          failed = ins.error.message.includes("SCREENSHOT_LIMIT")
            ? "Your trade was saved, but not all screenshots. Free allows 1 screenshot per trade and Pro allows 5."
            : "Your trade was saved, but a screenshot could not be saved: " + ins.error.message;
          break;
        }
      }
      if (failed) {
        window.alert(failed);
        window.location.href = "/trades/shots?id=" + id;
        return;
      }
    }

    window.location.href = "/trades";
  }

  if (!ready) return <main style={{ padding: 20, color: "var(--muted)" }}>Loading...</main>;

  if (accounts.length === 0) {
    return (
      <PageShell active={mode === "new" ? "add" : "trades"}>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <h1 style={{ fontSize: 22, color: "var(--ink)" }}>Create your trading account first</h1>
        <div style={card}>
          <label style={label}>Account name</label>
          <input style={input} value={accName} onChange={(e) => setAccName(e.target.value)} />
          <label style={label}>Starting balance</label>
          <input style={input} inputMode="decimal" value={accBalance} onChange={(e) => setAccBalance(e.target.value)} />
          <div style={{ marginTop: 14 }}>
            <button style={btn} onClick={createAccount}>Create account</button>
          </div>
        </div>
        {msg ? <p style={{ color: "var(--loss)" }}>{msg}</p> : null}
      </div>
    </PageShell>
    );
  }

  return (
    <PageShell active={mode === "new" ? "add" : "trades"}>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <h1 style={{ fontSize: 26, color: "var(--ink)", margin: "0 0 16px" }}>{mode === "new" ? "Add trade" : "Edit trade"}</h1>

      <div style={card}>
        {accounts.length > 1 ? (
          <>
            <label style={label}>Account</label>
            <select style={input} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </>
        ) : null}
        {(isPro && name2) || journal === 2 ? (
          <>
            <label style={label}>Journal</label>
            <select style={input} value={journal} onChange={(e) => setJournalNo(e.target.value === "2" ? 2 : 1)}>
              <option value={1}>Main journal</option>
              <option value={2}>{name2 || "Journal 2"}</option>
            </select>
          </>
        ) : null}
        <label style={label}>Instrument</label>
        <input style={input} value={instrument} onChange={(e) => setInstrument(e.target.value)} placeholder="NIFTY, EURUSD, BTCUSDT..." />
        <div style={grid2}>
          <div>
            <label style={label}>Market</label>
            <select style={input} value={market} onChange={(e) => setMarket(e.target.value)}>
              {MARKETS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={label}>Direction</label>
            <select style={input} value={direction} onChange={(e) => setDirection(e.target.value)}>
              <option value="long">Long (Buy)</option>
              <option value="short">Short (Sell)</option>
            </select>
          </div>
        </div>
        <label style={label}>Date</label>
        <input style={input} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div style={card}>
        <div style={grid2}>
          <div>
            <label style={label}>Entry price</label>
            <input style={input} inputMode="decimal" value={entry} onChange={(e) => setEntry(e.target.value)} />
          </div>
          <div>
            <label style={label}>Exit price</label>
            <input style={input} inputMode="decimal" value={exit} onChange={(e) => setExit(e.target.value)} />
          </div>
          <div>
            <label style={label}>Stop loss (optional)</label>
            <input style={input} inputMode="decimal" value={stop} onChange={(e) => setStop(e.target.value)} />
          </div>
          <div>
            <label style={label}>Take profit (optional)</label>
            <input style={input} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
        </div>
        <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 10, background: "var(--soft)", color: "var(--ink)", fontSize: 15 }}>
          Planned R:R: <b>{formatRR(rr)}</b>
          {stopBad ? <span style={{ color: "var(--loss)" }}> &nbsp;Stop loss is on the wrong side</span> : null}
          {targetBad ? <span style={{ color: "var(--loss)" }}> &nbsp;Take profit is on the wrong side</span> : null}
        </div>
      </div>

      <div style={card}>
        <div style={grid2}>
          <div>
            <label style={label}>Gross P&amp;L</label>
            <input style={input} inputMode="decimal" value={gross} onChange={(e) => setGross(e.target.value)} placeholder="Use a minus sign for a loss, e.g. -500" />
          </div>
          <div>
            <label style={label}>Risk amount</label>
            <input style={input} inputMode="decimal" value={risk} onChange={(e) => setRisk(e.target.value)} />
          </div>
          <div>
            <label style={label}>Brokerage</label>
            <input style={input} inputMode="decimal" value={brokerage} onChange={(e) => setBrokerage(e.target.value)} />
          </div>
          <div>
            <label style={label}>Other fees</label>
            <input style={input} inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={card}>
        <label style={{ ...label, marginTop: 0 }}>Strategy</label>
        <select style={input} value={strategy} onChange={(e) => setStrategy(e.target.value)}>
          <option value="">-- None --</option>
          {strategyOptions.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
          <option value={CUSTOM}>Custom strategy...</option>
        </select>
        {strategy === CUSTOM ? (
          <input style={{ ...input, marginTop: 8 }} value={customStrategy} onChange={(e) => setCustomStrategy(e.target.value)} placeholder="Strategy name" />
        ) : null}
        <label style={label}>Did you follow your plan?</label>
        <select style={input} value={followed} onChange={(e) => setFollowed(e.target.value)}>
          <option value="">-- Not sure --</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </div>

      <div style={card}>
        <label style={{ ...label, marginTop: 0 }}>Mistakes</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[...PRESET_MISTAKES, ...mistakes.filter((m) => !PRESET_MISTAKES.includes(m))].map((m) => {
            const on = mistakes.includes(m);
            return (
              <button
                key={m}
                type="button"
                onClick={() => toggleMistake(m)}
                style={{ padding: "8px 12px", borderRadius: 999, border: "1px solid " + (on ? "var(--loss)" : "var(--line)"), background: on ? "var(--loss-tint)" : "#FFFFFF", color: on ? "var(--loss)" : "var(--ink)", fontSize: 14, cursor: "pointer" }}
              >
                {m}
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input style={input} value={customMistake} onChange={(e) => setCustomMistake(e.target.value)} placeholder="Add your own mistake" />
          <button type="button" style={{ ...btn, background: "var(--ink)" }} onClick={addCustomMistake}>Add</button>
        </div>
      </div>

      <div style={card}>
        <label style={{ ...label, marginTop: 0 }}>What did you do right?</label>
        <textarea style={input} rows={2} value={didRight} onChange={(e) => setDidRight(e.target.value)} />
        <label style={label}>What went wrong?</label>
        <textarea style={input} rows={2} value={wentWrong} onChange={(e) => setWentWrong(e.target.value)} />
        <label style={label}>What did you learn?</label>
        <textarea style={input} rows={2} value={learned} onChange={(e) => setLearned(e.target.value)} />
        <label style={label}>What will you improve next time?</label>
        <textarea style={input} rows={2} value={improve} onChange={(e) => setImprove(e.target.value)} />
      </div>

      {mode === "new" ? (
        <div style={card}>
          <label style={{ ...label, marginTop: 0 }}>Screenshots (optional)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPickFiles} />
          <p className="muted" style={{ fontSize: 12.5, margin: "8px 0 0" }}>JPG, PNG or WebP, up to 5 MB each. Free allows 1 screenshot per trade and Pro allows 5.</p>
          {files.length > 0 ? (
            <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0", display: "grid", gap: 6 }}>
              {files.map((f, i) => (
                <li key={f.name + i} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 14, padding: "6px 10px", background: "var(--soft)", borderRadius: 8 }}>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                  <button type="button" onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} style={{ border: 0, background: "none", color: "var(--loss)", cursor: "pointer", fontWeight: 600 }}>Remove</button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div style={card}>
          <label style={{ ...label, marginTop: 0 }}>Screenshots</label>
          <a href={"/trades/shots?id=" + tradeId} className="btn btn-sm">Manage screenshots</a>
        </div>
      )}

      {msg ? <p style={{ color: "var(--loss)" }}>{msg}</p> : null}
      <div style={{ display: "flex", gap: 10, paddingBottom: 24 }}>
        <button style={{ ...btn, opacity: saving ? 0.6 : 1 }} disabled={saving} onClick={save}>
          {saving ? "Saving..." : mode === "new" ? "Save trade" : "Update trade"}
        </button>
        <a href="/trades" style={{ ...btn, background: "#FFFFFF", color: "var(--ink)", border: "1px solid var(--line)", textDecoration: "none", display: "inline-block" }}>Cancel</a>
      </div>
      </div>
    </PageShell>
  );
}
