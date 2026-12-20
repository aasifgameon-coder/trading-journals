"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const GREEN = "#0B7A4B";
const RED = "#DC2626";
const INK = "#182230";
const MUTED = "#667085";
const BORDER = "#E5E7EB";

const ERRORS: Record<string, string> = {
  NOT_SIGNED_IN: "Please log in first.",
  ACCOUNT_SUSPENDED: "This account is suspended. Please contact support.",
  TOO_MANY_ATTEMPTS: "Too many failed attempts. Please wait 15 minutes and try again.",
  INVALID_CODE: "This code is not valid. Check it and try again.",
  CODE_ALREADY_REDEEMED: "This code has already been used.",
  CODE_REVOKED: "This code has been cancelled.",
  CODE_EXPIRED: "This code has expired. Please contact support.",
};

export default function RedeemPage() {
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    async function init() {
      const { data: u } = await getSupabase().auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      setReady(true);
    }
    init();
  }, []);

  async function submit() {
    setMsg("");
    const c = code.trim();
    if (!c) {
      setIsError(true);
      return setMsg("Enter your redeem code.");
    }
    setBusy(true);
    const { data, error } = await getSupabase().rpc("redeem_code", { p_code: c });
    setBusy(false);
    if (error) {
      setIsError(true);
      return setMsg("Something went wrong: " + error.message);
    }
    const res = data as { ok: boolean; error?: string; expires_at?: string } | null;
    if (!res || !res.ok) {
      setIsError(true);
      return setMsg((res && res.error && ERRORS[res.error]) || "Could not redeem this code.");
    }
    setIsError(false);
    setDone(true);
    setMsg("Pro is active until " + new Date(res.expires_at ?? "").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + ".");
  }

  if (!ready) return <main style={{ padding: 20, color: MUTED }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 440, margin: "8vh auto", padding: 20 }}>
      <h1 style={{ fontSize: 24, color: INK, marginBottom: 4 }}>Redeem code</h1>
      <p style={{ color: MUTED, marginTop: 0 }}>Enter the code you received after your payment was approved.</p>

      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="TJ-XXXX-XXXX-XXXX"
        disabled={done}
        style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", border: "1px solid " + BORDER, borderRadius: 10, fontSize: 18, letterSpacing: 1, color: INK, background: "#FFFFFF" }}
      />

      {msg ? <p style={{ color: isError ? RED : GREEN, fontSize: 15 }}>{msg}</p> : null}

      {done ? (
        <a href="/dashboard" style={{ display: "inline-block", marginTop: 8, padding: "12px 18px", borderRadius: 10, background: "#16A36A", color: "#FFFFFF", textDecoration: "none", fontWeight: 600 }}>Go to dashboard</a>
      ) : (
        <button
          onClick={submit}
          disabled={busy}
          style={{ marginTop: 12, width: "100%", padding: "13px 18px", borderRadius: 10, border: "none", background: "#16A36A", color: "#FFFFFF", fontSize: 16, fontWeight: 600, cursor: "pointer", opacity: busy ? 0.6 : 1 }}
        >
          {busy ? "Checking..." : "Redeem"}
        </button>
      )}

      <p style={{ marginTop: 20, fontSize: 14 }}>
        <a href="/upgrade" style={{ color: GREEN }}>← Back to Upgrade</a>
      </p>
    </main>
  );
}
