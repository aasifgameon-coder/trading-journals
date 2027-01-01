"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Props = { pro: boolean; name2: string };

export default function ResetJournal(props: Props) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [which, setWhich] = useState<1 | 2>(1);
  const [count, setCount] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const label = which === 2 ? (props.name2 || "Journal 2") : "Main journal";

  function start() {
    setStep(1);
    setWhich(1);
    setTyped("");
    setMsg("");
    setCount(null);
    setOpen(true);
  }

  async function next() {
    setMsg("");
    try {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const res = await supabase.from("trades").select("id", { count: "exact", head: true }).eq("user_id", u.user.id).eq("journal", which);
      setCount(res.count ?? 0);
    } catch {
      setCount(null);
    }
    setStep(2);
  }

  async function doReset() {
    setBusy(true);
    setMsg("");
    try {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Please log in again.");
      for (let round = 0; round < 500; round++) {
        const list = await supabase.from("trades").select("id").eq("user_id", u.user.id).eq("journal", which).limit(100);
        if (list.error) throw new Error(list.error.message);
        const ids = (list.data ?? []).map((r: { id: string }) => r.id);
        if (ids.length === 0) break;
        const shots = await supabase.from("trade_screenshots").select("storage_path").in("trade_id", ids);
        const paths = (shots.data ?? []).map((r: { storage_path: string }) => r.storage_path);
        if (paths.length > 0) {
          await supabase.storage.from("screenshots").remove(paths);
        }
        const del = await supabase.from("trades").delete().in("id", ids);
        if (del.error) throw new Error(del.error.message);
      }
      window.location.href = "/dashboard";
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Reset failed. Please try again.");
      setBusy(false);
    }
  }

  const overlay: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", zIndex: 100, display: "grid", placeItems: "center", padding: 16 };
  const canDelete = typed.trim().toUpperCase() === "RESET" && !busy;

  const modal = (
    <div style={overlay} onClick={() => { if (!busy) setOpen(false); }}>
      <div className="card" style={{ width: "100%", maxWidth: 420, padding: 22 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Reset journal">
        {step === 1 ? (
          <div>
            <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>Reset journal data</h2>
            <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>Choose which journal you want to clear. All its trades, notes, mistakes and screenshots will be removed.</p>
            <label style={{ display: "flex", gap: 10, alignItems: "center", padding: 12, border: "1px solid " + (which === 1 ? "var(--brand)" : "var(--line)"), borderRadius: 12, marginBottom: 8, cursor: "pointer" }}>
              <input type="radio" name="rj" checked={which === 1} onChange={() => setWhich(1)} />
              <b>Main journal</b>
            </label>
            {props.pro ? (
              <label style={{ display: "flex", gap: 10, alignItems: "center", padding: 12, border: "1px solid " + (which === 2 ? "var(--brand)" : "var(--line)"), borderRadius: 12, marginBottom: 8, cursor: "pointer" }}>
                <input type="radio" name="rj" checked={which === 2} onChange={() => setWhich(2)} />
                <b>{props.name2 || "Journal 2"}</b>
              </label>
            ) : null}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={next}>Continue</button>
            </div>
          </div>
        ) : (
          <div>
            <h2 style={{ margin: "0 0 6px", fontSize: 19, color: "var(--loss)" }}>Are you absolutely sure?</h2>
            <p style={{ margin: "0 0 10px", fontSize: 14 }}>
              You are about to delete <b>{count === null ? "all" : count}</b> {count === 1 ? "trade" : "trades"} and everything attached to them in <b>{label}</b>. This cannot be undone.
            </p>
            <p className="muted" style={{ margin: "0 0 8px", fontSize: 13.5 }}>Your other journal, profile and plan stay untouched. Type <b>RESET</b> to confirm.</p>
            <input className="f" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type RESET" autoComplete="off" />
            {msg ? <p style={{ color: "var(--loss)", fontSize: 13.5, margin: "10px 0 0" }}>{msg}</p> : null}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setStep(1)}>Back</button>
              <button type="button" className="btn" disabled={!canDelete} onClick={doReset} style={{ background: "var(--loss)", color: "#fff", opacity: canDelete ? 1 : 0.5 }}>{busy ? "Deleting..." : "Delete everything"}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button type="button" className="logout" style={{ color: "var(--loss)" }} onClick={start}>Reset journal data</button>
      {open ? modal : null}
    </>
  );
}
