"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  function show(text: string, error: boolean) {
    setMsg(text);
    setIsError(error);
  }

  async function submit() {
    show("", false);
    const e = email.trim();
    if (!e || !password) return show("Enter your email and password.", true);
    if (mode === "signup" && password.length < 8) return show("Use a password with at least 8 characters.", true);
    setBusy(true);
    const supabase = getSupabase();
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email: e,
        password,
        options: { emailRedirectTo: window.location.origin + "/auth/callback" },
      });
      setBusy(false);
      if (error) return show("Sign up failed: " + error.message, true);
      return show("Account created. Check your email and click the verification link, then log in.", false);
    }
    const { error } = await supabase.auth.signInWithPassword({ email: e, password });
    setBusy(false);
    if (error) return show("Login failed: " + error.message, true);
    window.location.href = "/dashboard";
  }

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card rise" style={{ width: "100%", maxWidth: 400, padding: 26 }}>
        <a href="/" className="brand" style={{ marginBottom: 14, display: "inline-flex" }}>
          <span className="brand-mark" />
          <span>Trading Journals</span>
        </a>
        <h1 style={{ marginBottom: 2 }}>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="muted" style={{ marginTop: 0 }}>{mode === "login" ? "Log in to your account" : "Start free. 30 trades every month."}</p>

        <label className="fl" style={{ marginTop: 14 }}>Email</label>
        <input className="f" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />

        <label className="fl" style={{ marginTop: 14 }}>Password</label>
        <input
          className="f"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
        />

        {msg ? <p className={isError ? "neg" : "pos"} style={{ fontSize: 14 }}>{msg}</p> : null}

        <button type="button" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 16, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>
          {busy ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}
        </button>

        <p className="muted" style={{ textAlign: "center", fontSize: 14, marginTop: 18, marginBottom: 0 }}>
          {mode === "login" ? "New here? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              show("", false);
            }}
            style={{ background: "none", border: "none", color: "var(--brand-ink)", fontSize: 14, fontWeight: 600, cursor: "pointer", padding: 0, textDecoration: "underline" }}
          >
            {mode === "login" ? "Create an account" : "Log in"}
          </button>
        </p>
      </div>
    </main>
  );
}
