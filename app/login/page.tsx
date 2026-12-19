"use client";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

const box = { width: "100%", padding: 12, marginBottom: 12, border: "1px solid #E5E7EB", borderRadius: 10, fontSize: 16, boxSizing: "border-box" as const };
const btn = { width: "100%", padding: 12, marginBottom: 10, borderRadius: 10, border: "none", fontSize: 16, cursor: "pointer" };

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function signUp() {
    setBusy(true);
    setMsg("");
    const { error } = await getSupabase().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    setMsg(error ? error.message : "Account ban gaya. Email check karo (spam bhi) aur verification link isi browser mein kholo.");
  }

  async function signIn() {
    setBusy(true);
    setMsg("");
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else window.location.href = "/dashboard";
  }

  return (
    <main style={{ maxWidth: 380, margin: "10vh auto", padding: 24 }}>
      <h1>Trading Journals</h1>
      <input style={box} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input style={box} type="password" placeholder="Password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="button" disabled={busy} onClick={signIn} style={{ ...btn, background: "#16A36A", color: "#fff" }}>Login</button>
      <button type="button" disabled={busy} onClick={signUp} style={{ ...btn, background: "#fff", color: "#182230", border: "1px solid #E5E7EB" }}>Sign up</button>
      {msg && <p style={{ color: "#667085" }}>{msg}</p>}
    </main>
  );
}
