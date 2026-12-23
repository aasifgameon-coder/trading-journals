"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PageShell from "@/components/PageShell";

type Shot = { id: string; storage_path: string; url: string };

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export default function ShotsPage() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [tradeId, setTradeId] = useState("");
  const [title, setTitle] = useState("");
  const [shots, setShots] = useState<Shot[]>([]);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  function show(text: string, error: boolean) {
    setMsg(text);
    setIsError(error);
  }

  async function loadShots(id: string) {
    const supabase = getSupabase();
    const res = await supabase.from("trade_screenshots").select("id,storage_path").eq("trade_id", id).order("created_at", { ascending: true });
    if (res.error) return show("Could not load screenshots: " + res.error.message, true);
    const rows = (res.data ?? []) as { id: string; storage_path: string }[];
    if (rows.length === 0) {
      setShots([]);
      return;
    }
    const signed = await supabase.storage.from("screenshots").createSignedUrls(rows.map((r) => r.storage_path), 3600);
    if (signed.error) return show("Could not open screenshots: " + signed.error.message, true);
    const urls = new Map<string, string>();
    for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
    setShots(rows.map((r) => ({ id: r.id, storage_path: r.storage_path, url: urls.get(r.storage_path) ?? "" })));
  }

  useEffect(() => {
    async function init() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      setUserId(u.user.id);
      const id = new URLSearchParams(window.location.search).get("id") ?? "";
      setTradeId(id);
      if (!id) {
        show("Trade ID not found. Open this page from the Trades list.", true);
        setLoading(false);
        return;
      }
      const t = await supabase.from("trades").select("instrument,trade_date").eq("id", id).maybeSingle();
      if (t.error || !t.data) {
        show("Could not load trade: " + (t.error ? t.error.message : "not found"), true);
        setLoading(false);
        return;
      }
      const row = t.data as { instrument: string; trade_date: string };
      setTitle(row.instrument + " · " + row.trade_date);
      await loadShots(id);
      setLoading(false);
    }
    init();
  }, []);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    show("", false);
    const ext = TYPES[file.type];
    if (!ext) return show("Only JPG, PNG or WebP images are allowed.", true);
    if (file.size > MAX_BYTES) return show("The image is too large. The maximum size is 5 MB.", true);

    setBusy(true);
    const supabase = getSupabase();
    const path = userId + "/" + tradeId + "/" + Date.now() + "." + ext;
    const up = await supabase.storage.from("screenshots").upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) {
      setBusy(false);
      return show("Upload failed: " + up.error.message, true);
    }
    const ins = await supabase.from("trade_screenshots").insert({ trade_id: tradeId, user_id: userId, storage_path: path });
    if (ins.error) {
      await supabase.storage.from("screenshots").remove([path]);
      setBusy(false);
      if (ins.error.message.includes("SCREENSHOT_LIMIT")) return show("Screenshot limit reached for your plan. Free allows 1 screenshot per trade and Pro allows 5.", true);
      return show("Could not save the screenshot: " + ins.error.message, true);
    }
    await loadShots(tradeId);
    setBusy(false);
    show("Screenshot uploaded.", false);
  }

  async function remove(s: Shot) {
    if (!window.confirm("Delete this screenshot?")) return;
    setBusy(true);
    show("", false);
    const supabase = getSupabase();
    const rem = await supabase.storage.from("screenshots").remove([s.storage_path]);
    if (rem.error) {
      setBusy(false);
      return show("Could not delete the file: " + rem.error.message, true);
    }
    const del = await supabase.from("trade_screenshots").delete().eq("id", s.id);
    if (del.error) {
      setBusy(false);
      return show("Could not delete the screenshot record: " + del.error.message, true);
    }
    await loadShots(tradeId);
    setBusy(false);
  }

  if (loading) return <PageShell active="trades"><p className="muted">Loading...</p></PageShell>;

  return (
    <PageShell active="trades">
      <div className="page-head rise">
        <div>
          <h1>Screenshots</h1>
          {title ? <p>{title}</p> : null}
        </div>
        <a href="/trades" className="btn btn-sm">← All trades</a>
      </div>

      {tradeId ? (
        <div className="card rise" style={{ marginBottom: 14 }}>
          <label className="fl">Upload a screenshot (JPG, PNG or WebP, up to 5 MB)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={onPick} />
        </div>
      ) : null}

      {msg ? <p className={isError ? "neg" : "pos"} style={{ fontSize: 14 }}>{msg}</p> : null}

      {shots.length === 0 ? (
        <p className="muted">No screenshots yet.</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
          {shots.map((s) => (
            <div key={s.id} className="card rise" style={{ padding: 10 }}>
              {s.url ? (
                <a href={s.url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.url} alt="Trade screenshot" style={{ width: "100%", borderRadius: 10, display: "block" }} />
                </a>
              ) : (
                <div className="muted" style={{ fontSize: 13 }}>Preview not available.</div>
              )}
              <button type="button" className="btn btn-sm" disabled={busy} onClick={() => remove(s)} style={{ marginTop: 8, color: "var(--loss)" }}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
