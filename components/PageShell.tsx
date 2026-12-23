"use client";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { getSupabase } from "@/lib/supabase";
import AppShell from "@/components/AppShell";
import type { NavKey } from "@/components/AppShell";

// Loads who is logged in and their plan, then wraps the page in the app shell (menu, tab bar).
export default function PageShell(props: { active: NavKey; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("free");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      setEmail(u.user.email ?? "");
      const prof = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      if (prof.data && (prof.data as { role: string }).role === "admin") setIsAdmin(true);
      const sub = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", u.user.id).maybeSingle();
      if (sub.data) {
        const sd = sub.data as { plan: string; expires_at: string | null };
        setPlan(sd.plan === "pro" && sd.expires_at && new Date(sd.expires_at) > new Date() ? "pro" : "free");
      }
      setReady(true);
    }
    load();
  }, []);

  if (!ready) return <main style={{ padding: 24, color: "#7A8599" }}>Loading...</main>;

  return (
    <AppShell active={props.active} email={email} plan={plan} isAdmin={isAdmin}>
      {props.children}
    </AppShell>
  );
}
