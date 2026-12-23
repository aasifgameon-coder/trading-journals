"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PageShell from "@/components/PageShell";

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

  if (!ready) return <PageShell active="plan"><p className="muted">Loading...</p></PageShell>;

  return (
    <PageShell active="plan">
      <div className="card rise" style={{ maxWidth: 460, margin: "4vh auto" }}>
        <h1 style={{ marginBottom: 2 }}>Redeem code</h1>
        <p className="muted" style={{ marginTop: 0 }}>Enter the code you received after your payment was approved.</p>

        <input
          className="f"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => { if (e.key === "Enter" && !done) submit(); }}
          placeholder="TJ-XXXX-XXXX-XXXX"
          disabled={done}
          style={{ fontSize: 18, letterSpacing: 1 }}
        />

        {msg ? <p className={isError ? "neg" : "pos"} style={{ fontSize: 15 }}>{msg}</p> : null}

        {done ? (
          <a href="/dashboard" className="btn btn-primary btn-lg" style={{ marginTop: 8 }}>Go to dashboard</a>
        ) : (
          <button type="button" className="btn btn-primary btn-lg" onClick={submit} disabled={busy} style={{ marginTop: 12, width: "100%", opacity: busy ? 0.6 : 1 }}>
            {busy ? "Checking..." : "Redeem"}
          </button>
        )}

        <p style={{ marginTop: 18, marginBottom: 0, fontSize: 14 }}>
          <a href="/upgrade" style={{ color: "var(--brand-ink)", fontWeight: 600 }}>← Back to Upgrade</a>
        </p>
      </div>
    </PageShell>
  );
}
