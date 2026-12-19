"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Trade = {
  id: string;
  trade_date: string;
  instrument: string;
  direction: string;
  market_type: string;
  net_pnl: number;
  r_multiple: number | null;
};

const th = { padding: "8px 6px", fontWeight: 500, color: "#667085", fontSize: 13, textAlign: "left" as const };
const td = { padding: "12px 6px", borderTop: "1px solid #EEF1F5" };

function money(n: number) {
  const s = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return (n < 0 ? "-" : "+") + "₹" + s;
}

export default function Trades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    const { data, error } = await getSupabase()
      .from("trades")
      .select("id,trade_date,instrument,direction,market_type,net_pnl,r_multiple")
      .order("trade_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) setMsg("Trades load nahi hue: " + error.message);
    else setTrades((data ?? []) as Trade[]);
  }

  useEffect(() => {
    getSupabase().auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login";
        return;
      }
      await load();
      setReady(true);
    });
  }, []);

  async function remove(id: string) {
    if (!window.confirm("Is trade ko delete karein? Yeh wapas nahi aayega.")) return;
    const supabase = getSupabase();
    const shots = await supabase.from("trade_screenshots").select("storage_path").eq("trade_id", id);
    const paths = ((shots.data ?? []) as { storage_path: string }[]).map((s) => s.storage_path);
    if (paths.length > 0) await supabase.storage.from("screenshots").remove(paths);
    const { error } = await supabase.from("trades").delete().eq("id", id);
    if (error) {
      setMsg("Delete nahi hua: " + error.message);
      return;
    }
    setTrades((cur) => cur.filter((t) => t.id !== id));
    setMsg("Trade delete ho gaya.");
  }

  if (!ready) return <main style={{ padding: 24 }}>Loading...</main>;

  const total = trades.reduce((sum, t) => sum + Number(t.net_pnl), 0);

  return (
    <main style={{ maxWidth: 800, margin: "5vh auto", padding: 24 }}>
      <p><a href="/dashboard">← Dashboard</a></p>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ margin: 0 }}>Trades</h1>
        <a href="/trades/new" style={{ padding: "10px 16px", borderRadius: 10, background: "#0D7F51", color: "#fff", textDecoration: "none" }}>Add trade</a>
      </div>
      <p style={{ color: "#667085" }}>
        {trades.length} trades, total net P&L: <b style={{ color: total < 0 ? "#DC2626" : "#0B7A4B" }}>{money(total)}</b>
      </p>

      {trades.length === 0 ? (
        <p>Abhi koi trade nahi hai. <a href="/trades/new">Pehla trade add karo.</a></p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 620, borderCollapse: "collapse", fontSize: 15 }}>
            <thead>
              <tr>
                <th style={th}>Date</th>
                <th style={th}>Instrument</th>
                <th style={th}>Side</th>
                <th style={{ ...th, textAlign: "right" }}>R</th>
                <th style={{ ...th, textAlign: "right" }}>Net P&L</th>
                <th style={th}></th>
              </tr>
            </thead>
            <tbody>
              {trades.map((t) => (
                <tr key={t.id}>
                  <td style={td}>{t.trade_date}</td>
                  <td style={{ ...td, fontWeight: 600 }}>{t.instrument}</td>
                  <td style={td}>{t.direction === "long" ? "Long" : "Short"}</td>
                  <td style={{ ...td, textAlign: "right" }}>{t.r_multiple === null ? "-" : Number(t.r_multiple).toFixed(2)}</td>
                  <td style={{ ...td, textAlign: "right", fontWeight: 600, color: Number(t.net_pnl) < 0 ? "#DC2626" : "#0B7A4B" }}>{money(Number(t.net_pnl))}</td>
                  <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                    <a href={"/trades/edit?id=" + t.id} style={{ marginRight: 14 }}>Edit</a>
                    <a href={"/trades/shots?id=" + t.id} style={{ marginRight: 14 }}>Screenshots</a>
                    <button type="button" onClick={() => remove(t.id)} style={{ border: "none", background: "none", color: "#B42318", fontSize: 15, cursor: "pointer" }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {msg && <p style={{ color: "#667085" }}>{msg}</p>}
    </main>
  );
}
