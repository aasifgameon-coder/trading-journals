"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function check() {
      const supabase = getSupabase();
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setState("invalid");
          return;
        }
      }
      const { data } = await supabase.auth.getUser();
      setState(data.user ? "ready" : "invalid");
    }
    check();
  }, []);

  async function save() {
    setMsg("");
    if (password.length < 8) return setMsg("Use a password with at least 8 characters.");
    if (password !== confirm) return setMsg("The two passwords do not match.");
    setBusy(true);
    const { error } = await getSupabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg("Could not change the password: " + error.message);
    setState("done");
  }

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card rise" style={{ width: "100%", maxWidth: 420, padding: 26 }}>
        <a href="/" className="brand" style={{ marginBottom: 18, display: "inline-flex" }}>
          <span className="brand-mark" />
          <span>Trading Journals</span>
        </a>

        {state === "checking" ? <p className="muted">Checking your link...</p> : null}

        {state === "invalid" ? (
          <>
            <h1 style={{ marginBottom: 6 }}>This link has expired</h1>
            <p className="muted">The password reset link is not valid any more. Request a new one from the login page.</p>
            <a href="/login" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 8 }}>Back to log in</a>
          </>
        ) : null}

        {state === "ready" ? (
          <>
            <h1 style={{ marginBottom: 2 }}>Set a new password</h1>
            <p className="muted" style={{ marginTop: 0 }}>Choose a password you have not used elsewhere.</p>
            <label className="fl" style={{ marginTop: 14 }}>New password</label>
            <input className="f" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
            <label className="fl" style={{ marginTop: 14 }}>Confirm new password</label>
            <input className="f" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
            {msg ? <p className="neg" style={{ fontSize: 14 }}>{msg}</p> : null}
            <button type="button" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 18, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={save}>
              {busy ? "Saving..." : "Save new password"}
            </button>
          </>
        ) : null}

        {state === "done" ? (
          <>
            <h1 style={{ marginBottom: 6 }}>Password changed</h1>
            <p className="muted">Your password has been updated. You are logged in.</p>
            <a href="/dashboard" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 8 }}>Go to dashboard</a>
          </>
        ) : null}
      </div>
    </main>
  );
}
