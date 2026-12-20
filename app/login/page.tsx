"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

const input: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "12px 14px", border: "1px solid #E5E7EB", borderRadius: 10, fontSize: 16, background: "#FFFFFF", color: "#182230" };
const btn: React.CSSProperties = { width: "100%", padding: "13px 18px", borderRadius: 10, border: "none", background: "#16A36A", color: "#FFFFFF", fontSize: 16, fontWeight: 600, cursor: "pointer" };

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
    <main style={{ maxWidth: 400, margin: "8vh auto", padding: 20 }}>
      <h1 style={{ fontSize: 26, color: "#182230", marginBottom: 4 }}>Trading Journals</h1>
      <p style={{ color: "#667085", marginTop: 0 }}>{mode === "login" ? "Log in to your account" : "Create your free account"}</p>

      <label style={{ display: "block", fontSize: 13, color: "#667085", margin: "14px 0 4px" }}>Email</label>
      <input style={input} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />

      <label style={{ display: "block", fontSize: 13, color: "#667085", margin: "14px 0 4px" }}>Password</label>
      <input
        style={input}
        type="password"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {msg ? <p style={{ color: isError ? "#DC2626" : "#0B7A4B", fontSize: 14 }}>{msg}</p> : null}

      <div style={{ marginTop: 16 }}>
        <button style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>
          {busy ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}
        </button>
      </div>

      <p style={{ textAlign: "center", color: "#667085", fontSize: 14, marginTop: 18 }}>
        {mode === "login" ? "New here? " : "Already have an account? "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            show("", false);
          }}
          style={{ background: "none", border: "none", color: "#0B7A4B", fontSize: 14, cursor: "pointer", padding: 0, textDecoration: "underline" }}
        >
          {mode === "login" ? "Create an account" : "Log in"}
        </button>
      </p>
    </main>
  );
}
