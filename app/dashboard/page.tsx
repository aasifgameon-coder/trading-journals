"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import DashboardView from "@/components/DashboardView";
import type { DashTrade } from "@/components/DashboardView";

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("free");
  const [isAdmin, setIsAdmin] = useState(false);
  const [startingBalance, setStartingBalance] = useState(0);
  const [trades, setTrades] = useState<DashTrade[]>([]);

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      setEmail(u.user.email ?? "");

      const profRes = await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
      if (profRes.data && (profRes.data as { role: string }).role === "admin") setIsAdmin(true);

      const subRes = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", u.user.id).maybeSingle();
      if (subRes.error) {
        setError("Could not load your plan: " + subRes.error.message);
      } else if (subRes.data) {
        const sd = subRes.data as { plan: string; expires_at: string | null };
        setPlan(sd.plan === "pro" && sd.expires_at && new Date(sd.expires_at) > new Date() ? "pro" : "free");
      }

      const accRes = await supabase.from("trading_accounts").select("starting_balance,manual_balance_adjustment");
      if (accRes.error) {
        setError("Could not load your account: " + accRes.error.message);
      } else {
        const rows = (accRes.data ?? []) as { starting_balance: unknown; manual_balance_adjustment: unknown }[];
        let sum = 0;
        for (const a of rows) sum += Number(a.starting_balance ?? 0) + Number(a.manual_balance_adjustment ?? 0);
        setStartingBalance(sum);
      }

      const all: DashTrade[] = [];
      let from = 0;
      const pageSize = 1000;
      while (true) {
        const tRes = await supabase
          .from("trades")
          .select("id,trade_date,instrument,direction,entry_price,stop_loss,take_profit,net_pnl,r_multiple")
          .order("trade_date", { ascending: true })
          .order("created_at", { ascending: true })
          .range(from, from + pageSize - 1);
        if (tRes.error) {
          setError("Could not load trades: " + tRes.error.message);
          break;
        }
        const rows = (tRes.data ?? []) as Record<string, unknown>[];
        for (const r of rows) {
          all.push({
            id: String(r.id),
            trade_date: String(r.trade_date),
            instrument: String(r.instrument),
            direction: String(r.direction),
            entry_price: numOrNull(r.entry_price),
            stop_loss: numOrNull(r.stop_loss),
            take_profit: numOrNull(r.take_profit),
            net_pnl: Number(r.net_pnl),
            r_multiple: numOrNull(r.r_multiple),
          });
        }
        if (rows.length < pageSize) break;
        from += pageSize;
      }
      setTrades(all);
      setLoading(false);
    }
    load();
  }, []);

  async function logout() {
    await getSupabase().auth.signOut();
    window.location.href = "/login";
  }

  if (loading) return <main style={{ padding: 20, color: "#667085" }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
      {error ? <p style={{ color: "#DC2626" }}>{error}</p> : null}
      <DashboardView trades={trades} startingBalance={startingBalance} plan={plan} email={email} isAdmin={isAdmin} />
      <div style={{ marginTop: 20 }}>
        <button
          onClick={logout}
          style={{ padding: "10px 16px", borderRadius: 10, border: "1px solid #E5E7EB", background: "#FFFFFF", color: "#182230", fontSize: 15, cursor: "pointer" }}
        >
          Logout
        </button>
      </div>
    </main>
  );
}
