"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

const link = {
  display: "block",
  padding: 14,
  marginBottom: 10,
  borderRadius: 10,
  border: "1px solid #E5E7EB",
  background: "#fff",
  color: "#182230",
  textDecoration: "none",
  fontSize: 16,
} as const;

export default function Dashboard() {
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login";
        return;
      }
      setEmail(data.user.email ?? "");
      const { data: sub } = await supabase.from("subscriptions").select("plan").maybeSingle();
      setPlan(sub?.plan ?? "not found");
      setReady(true);
    });
  }, []);

  async function logout() {
    await getSupabase().auth.signOut();
    window.location.href = "/login";
  }

  if (!ready) return <main style={{ padding: 24 }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 480, margin: "8vh auto", padding: 24 }}>
      <h1>Dashboard</h1>
      <p>Logged in as: <b>{email}</b></p>
      <p>Plan: <b>{plan}</b></p>

      <a href="/trades/new" style={{ ...link, background: "#0D7F51", color: "#fff", border: "none" }}>Add trade</a>
      <a href="/trades" style={link}>All trades</a>

      <button type="button" onClick={logout} style={{ marginTop: 14, padding: 12, borderRadius: 10, border: "1px solid #E5E7EB", background: "#fff", fontSize: 16 }}>Logout</button>
    </main>
  );
}
