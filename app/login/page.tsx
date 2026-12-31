"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "signup") setMode("signup");
  }, []);

  async function forgot() {
    show("", false);
    const e = email.trim();
    if (!e) return show("Enter your email above first, then tap Forgot password.", true);
    setBusy(true);
    const { error } = await getSupabase().auth.resetPasswordForEmail(e, { redirectTo: window.location.origin + "/reset-password" });
    setBusy(false);
    if (error) return show("Could not send the reset email: " + error.message, true);
    show("If this email has an account, a password reset link is on its way. Check your inbox and spam folder.", false);
  }

  function show(text: string, error: boolean) {
    setMsg(text);
    setIsError(error);
  }

  async function submit() {
    show("", false);
    const e = email.trim();
    if (!e || !password) return show("Enter your email and password.", true);
    if (mode === "signup" && name.trim().length < 2) return show("Enter your full name.", true);
    if (mode === "signup" && password.length < 8) return show("Use a password with at least 8 characters.", true);
    setBusy(true);
    const supabase = getSupabase();
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email: e,
        password,
        options: { emailRedirectTo: window.location.origin + "/auth/callback", data: { full_name: name.trim().slice(0, 80) } },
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

  function switchMode(m: "login" | "signup") {
    setMode(m);
    show("", false);
  }

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card rise" style={{ width: "100%", maxWidth: 420, padding: 26 }}>
        <a href="/" className="brand" style={{ marginBottom: 18, display: "inline-flex" }}>
          <span className="brand-mark" />
          <span>Trading Journals</span>
        </a>

        <div className="seg" role="tablist" aria-label="Log in or sign up" style={{ display: "flex", width: "100%" }}>
          <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} style={{ flex: 1 }} onClick={() => switchMode("login")}>
            Log in
          </button>
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} style={{ flex: 1 }} onClick={() => switchMode("signup")}>
            Sign up
          </button>
        </div>

        <h1 style={{ margin: "20px 0 2px" }}>{mode === "login" ? "Welcome back" : "Create your free account"}</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          {mode === "login" ? "Log in to see your journal." : "30 trades every month, free. No card needed."}
        </p>

        {mode === "signup" ? (
          <>
            <label className="fl" style={{ marginTop: 14 }}>Full name</label>
            <input className="f" type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </>
        ) : null}

        <label className="fl" style={{ marginTop: 14 }}>Email</label>
        <input className="f" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />

        <label className="fl" style={{ marginTop: 14 }}>Password</label>
        <input
          className="f"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
        />

        {mode === "login" ? (
          <div style={{ textAlign: "right", marginTop: 8 }}>
            <button type="button" disabled={busy} onClick={forgot} style={{ background: "none", border: "none", color: "var(--brand-ink)", fontSize: 13.5, fontWeight: 600, cursor: "pointer", padding: 0 }}>
              Forgot password?
            </button>
          </div>
        ) : null}

        {msg ? <p className={isError ? "neg" : "pos"} style={{ fontSize: 14 }}>{msg}</p> : null}

        <button type="button" className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 18, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>
          {busy ? "Please wait..." : mode === "login" ? "Log in" : "Create free account"}
        </button>

        <p className="muted" style={{ textAlign: "center", fontSize: 13, marginTop: 16, marginBottom: 0 }}>
          {mode === "login" ? "New here? Tap Sign up above." : "You will get a verification email. Confirm it, then log in."}
        </p>
      </div>
    </main>
  );
}
