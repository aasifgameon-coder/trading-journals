"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import DashboardView from "@/components/DashboardView";
import type { DashTrade } from "@/components/DashboardView";

export default function Dashboard() {
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("free");
  const [trades, setTrades] = useState<DashTrade[]>([]);
  const [startingBalance, setStartingBalance] = useState(0);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login";
        return;
      }
      setEmail(data.user.email ?? "");

      const sub = await supabase.from("subscriptions").select("plan").maybeSingle();
      if (sub.data?.plan) setPlan(String(sub.data.plan));

      const acc = await supabase.from("trading_accounts").select("starting_balance,manual_balance_adjustment");
      if (acc.error) {
        setMsg("Account load nahi hua: " + acc.error.message);
      } else {
        const rows = (acc.data ?? []) as { starting_balance: number; manual_balance_adjustment: number }[];
        setStartingBalance(rows.reduce((sum, a) => sum + Number(a.starting_balance) + Number(a.manual_balance_adjustment), 0));
      }

      const all: DashTrade[] = [];
      for (let from = 0; ; from += 1000) {
        const res = await supabase
          .from("trades")
          .select("id,trade_date,instrument,direction,net_pnl,r_multiple")
          .order("trade_date", { ascending: true })
          .order("created_at", { ascending: true })
          .range(from, from + 999);
        if (res.error) {
          setMsg("Trades load nahi hue: " + res.error.message);
          break;
        }
        const rows = (res.data ?? []) as {
          id: string;
          trade_date: string;
          instrument: string;
          direction: string;
          net_pnl: number;
          r_multiple: number | null;
        }[];
        rows.forEach((r) =>
          all.push({
            id: r.id,
            trade_date: r.trade_date,
            instrument: r.instrument,
            direction: r.direction,
            net_pnl: Number(r.net_pnl),
            r_multiple: r.r_multiple === null ? null : Number(r.r_multiple),
          })
        );
        if (rows.length < 1000) break;
      }
      setTrades(all);
      setReady(true);
    });
  }, []);

  async function logout() {
    await getSupabase().auth.signOut();
    window.location.href = "/login";
  }

  if (!ready) return <main style={{ padding: 24 }}>Loading...</main>;

  return (
    <div>
      <DashboardView trades={trades} startingBalance={startingBalance} plan={plan} email={email} />
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 20px 40px" }}>
        {msg && <p style={{ color: "#B42318" }}>{msg}</p>}
        <button type="button" onClick={logout} style={{ padding: 12, borderRadius: 10, border: "1px solid #E5E7EB", background: "#fff", fontSize: 16 }}>Logout</button>
      </div>
    </div>
  );
}
