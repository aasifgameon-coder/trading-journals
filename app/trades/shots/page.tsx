"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Shot = { id: string; storage_path: string; url: string };

const btn = { padding: "12px 16px", borderRadius: 10, border: "none", fontSize: 16, cursor: "pointer", background: "#16A36A", color: "#fff" };

export default function Shots() {
  const [tradeId, setTradeId] = useState("");
  const [userId, setUserId] = useState("");
  const [title, setTitle] = useState("");
  const [shots, setShots] = useState<Shot[]>([]);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadShots(id: string) {
    const supabase = getSupabase();
    const res = await supabase.from("trade_screenshots").select("id,storage_path").eq("trade_id", id).order("created_at");
    if (res.error) {
      setMsg("Screenshots load nahi hue: " + res.error.message);
      return;
    }
    const rows = (res.data ?? []) as { id: string; storage_path: string }[];
    if (rows.length === 0) {
      setShots([]);
      return;
    }
    const signed = await supabase.storage.from("screenshots").createSignedUrls(
      rows.map((r) => r.storage_path),
      3600
    );
    const urlByPath: Record<string, string> = {};
    (signed.data ?? []).forEach((s) => {
      if (s.path && s.signedUrl) urlByPath[s.path] = s.signedUrl;
    });
    setShots(rows.map((r) => ({ id: r.id, storage_path: r.storage_path, url: urlByPath[r.storage_path] ?? "" })));
  }

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id") ?? "";
    setTradeId(id);
    getSupabase().auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login";
        return;
      }
      setUserId(data.user.id);
      if (!id) {
        setMsg("Trade ka id nahi mila. /trades se wapas aao.");
        setReady(true);
        return;
      }
      const t = await getSupabase().from("trades").select("instrument,trade_date").eq("id", id).maybeSingle();
      if (t.error || !t.data) {
        setMsg("Trade nahi mila.");
        setReady(true);
        return;
      }
      setTitle(String(t.data.instrument) + " (" + String(t.data.trade_date) + ")");
      await loadShots(id);
      setReady(true);
    });
  }, []);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMsg("Sirf JPG, PNG ya WebP photo chalegi.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMsg("Photo 5 MB se chhoti honi chahiye.");
      return;
    }
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = userId + "/" + tradeId + "/" + Date.now() + "." + ext;
    const supabase = getSupabase();

    setBusy(true);
    const up = await supabase.storage.from("screenshots").upload(path, file, { contentType: file.type });
    if (up.error) {
      setBusy(false);
      setMsg("Upload nahi hua: " + up.error.message);
      return;
    }
    const ins = await supabase.from("trade_screenshots").insert({ trade_id: tradeId, user_id: userId, storage_path: path });
    if (ins.error) {
      await supabase.storage.from("screenshots").remove([path]);
      setBusy(false);
      if (ins.error.message.includes("SCREENSHOT_LIMIT")) setMsg("Aapke plan mein is trade par itne hi screenshots allowed hain. Free: 1, Pro: 5. Naya lagane ke liye pehle purana delete karo.");
      else setMsg("Screenshot save nahi hua: " + ins.error.message);
      return;
    }
    await loadShots(tradeId);
    setBusy(false);
    setMsg("Screenshot jud gaya.");
  }

  async function remove(s: Shot) {
    if (!window.confirm("Is screenshot ko delete karein?")) return;
    const supabase = getSupabase();
    setBusy(true);
    const rm = await supabase.storage.from("screenshots").remove([s.storage_path]);
    if (rm.error) {
      setBusy(false);
      setMsg("Delete nahi hua: " + rm.error.message);
      return;
    }
    const del = await supabase.from("trade_screenshots").delete().eq("id", s.id);
    if (del.error) {
      setBusy(false);
      setMsg("Delete nahi hua: " + del.error.message);
      return;
    }
    await loadShots(tradeId);
    setBusy(false);
    setMsg("Screenshot delete ho gaya.");
  }

  if (!ready) return <main style={{ padding: 24 }}>Loading...</main>;

  return (
    <main style={{ maxWidth: 520, margin: "5vh auto", padding: 24 }}>
      <p><a href="/trades">← Trades</a></p>
      <h1>Screenshots</h1>
      {title && <p style={{ color: "#667085" }}>{title}</p>}

      {tradeId && (
        <p>
          <label style={{ ...btn, display: "inline-block", opacity: busy ? 0.6 : 1 }}>
            {busy ? "Ruko..." : "Screenshot jodo"}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onPick} disabled={busy} style={{ display: "none" }} />
          </label>
        </p>
      )}

      {shots.length === 0 ? (
        <p style={{ color: "#667085" }}>Abhi koi screenshot nahi hai.</p>
      ) : (
        shots.map((s) => (
          <div key={s.id} style={{ marginBottom: 20 }}>
            {s.url ? (
              <img src={s.url} alt="Trade screenshot" style={{ maxWidth: "100%", borderRadius: 10, border: "1px solid #E5E7EB" }} />
            ) : (
              <p style={{ color: "#667085" }}>Photo dikh nahi paayi.</p>
            )}
            <div>
              <button type="button" disabled={busy} onClick={() => remove(s)} style={{ border: "none", background: "none", color: "#B42318", fontSize: 15, cursor: "pointer", padding: "8px 0" }}>Delete</button>
            </div>
          </div>
        ))
      )}

      {msg && <p style={{ color: "#667085" }}>{msg}</p>}
    </main>
  );
}
