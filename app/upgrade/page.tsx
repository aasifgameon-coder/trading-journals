"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { ymd } from "@/lib/stats";

type Req = { id: string; utr: string; amount: number; payment_date: string; status: string; admin_note: string | null; created_at: string };

const UPI_ID = "rezaaasif@fam";
const PRICE = 149;
const UPI_LINK = "upi://pay?pa=" + UPI_ID + "&pn=Trading%20Journals&am=" + PRICE + "&cu=INR&tn=Trading%20Journals%20Pro";

const GREEN = "#0B7A4B";
const RED = "#DC2626";
const INK = "#182230";
const MUTED = "#667085";
const BORDER = "#E5E7EB";
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const card: React.CSSProperties = { background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 16, marginBottom: 14 };
const label: React.CSSProperties = { display: "block", fontSize: 13, color: MUTED, marginBottom: 4, marginTop: 12 };
const input: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "10px 12px", border: "1px solid " + BORDER, borderRadius: 10, fontSize: 16, background: "#FFFFFF", color: INK };
const btn: React.CSSProperties = { padding: "12px 18px", borderRadius: 10, border: "none", background: "#16A36A", color: "#FFFFFF", fontSize: 16, fontWeight: 600, cursor: "pointer", textDecoration: "none", display: "inline-block" };

function badge(status: string): { text: string; color: string; bg: string } {
  if (status === "approved") return { text: "Approved", color: GREEN, bg: "#E8F6EF" };
  if (status === "rejected") return { text: "Rejected", color: RED, bg: "#FEF2F2" };
  return { text: "Pending review", color: "#B54708", bg: "#FFFAEB" };
}

export default function UpgradePage() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState("free");
  const [expires, setExpires] = useState<string | null>(null);
  const [used, setUsed] = useState(0);
  const [reqs, setReqs] = useState<Req[]>([]);
  const [copied, setCopied] = useState(false);

  const [utr, setUtr] = useState("");
  const [amount, setAmount] = useState(String(PRICE));
  const [payDate, setPayDate] = useState(ymd(new Date()));
  const [proof, setProof] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  function show(text: string, error: boolean) {
    setMsg(text);
    setIsError(error);
  }

  async function loadReqs(uid: string) {
    const supabase = getSupabase();
    const res = await supabase
      .from("payment_requests")
      .select("id,utr,amount,payment_date,status,admin_note,created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });
    if (res.error) return show("Could not load your payment requests: " + res.error.message, true);
    setReqs(
      ((res.data ?? []) as Record<string, unknown>[]).map((r) => ({
        id: String(r.id),
        utr: String(r.utr),
        amount: Number(r.amount),
        payment_date: String(r.payment_date),
        status: String(r.status),
        admin_note: r.admin_note === null || r.admin_note === undefined ? null : String(r.admin_note),
        created_at: String(r.created_at),
      }))
    );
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
      setEmail(u.user.email ?? "");
      const sub = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", u.user.id).maybeSingle();
      if (sub.data) {
        const s = sub.data as { plan: string; expires_at: string | null };
        setPlan(s.plan);
        setExpires(s.expires_at);
      }
      const month = new Date().toLocaleString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
      const usage = await supabase.from("trade_usage").select("used").eq("month", month).maybeSingle();
      if (usage.data) setUsed(Number((usage.data as { used: number }).used));
      await loadReqs(u.user.id);
      setLoading(false);
    }
    init();
  }, []);

  async function copyUpi() {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      show("Could not copy. Please select and copy the UPI ID manually.", true);
    }
  }

  async function submit() {
    show("", false);
    const cleanUtr = utr.trim();
    if (!/^[A-Za-z0-9]{6,30}$/.test(cleanUtr)) return show("Enter a valid UTR / transaction ID (6 to 30 letters or digits, no spaces).", true);
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return show("Enter the amount you paid.", true);
    if (!payDate) return show("Choose the payment date.", true);
    if (proof) {
      if (!TYPES[proof.type]) return show("The proof must be a JPG, PNG or WebP image.", true);
      if (proof.size > MAX_BYTES) return show("The proof image is too large. The maximum size is 5 MB.", true);
    }

    setBusy(true);
    const supabase = getSupabase();
    let proofPath: string | null = null;
    if (proof) {
      proofPath = userId + "/" + Date.now() + "." + TYPES[proof.type];
      const up = await supabase.storage.from("payment-proofs").upload(proofPath, proof, { contentType: proof.type, upsert: false });
      if (up.error) {
        setBusy(false);
        return show("Could not upload the proof: " + up.error.message, true);
      }
    }
    const ins = await supabase.from("payment_requests").insert({
      user_id: userId,
      email,
      utr: cleanUtr,
      amount: amt,
      payment_date: payDate,
      proof_path: proofPath,
      status: "pending",
    });
    if (ins.error) {
      if (proofPath) await supabase.storage.from("payment-proofs").remove([proofPath]);
      setBusy(false);
      if (ins.error.message.includes("payment_utr_unique")) return show("This UTR has already been submitted. If you think this is a mistake, contact support.", true);
      return show("Could not submit your request: " + ins.error.message, true);
    }
    setUtr("");
    setProof(null);
    await loadReqs(userId);
    setBusy(false);
    show("Payment submitted. The admin will verify it, and Pro will switch on for your account automatically.", false);
  }

  if (loading) return <main style={{ padding: 20, color: MUTED }}>Loading...</main>;

  const isPro = plan === "pro" && !!expires && new Date(expires) > new Date();

  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h1 style={{ fontSize: 24, color: INK, margin: 0 }}>Upgrade to Pro</h1>
        <a href="/dashboard" style={{ color: GREEN, fontSize: 15 }}>← Dashboard</a>
      </div>

      <div style={{ ...card, marginTop: 14 }}>
        <div style={{ fontSize: 13, color: MUTED }}>Your plan</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: isPro ? GREEN : INK }}>{isPro ? "Pro" : "Free"}</div>
        {isPro && expires ? <div style={{ color: MUTED, fontSize: 14 }}>Active until {new Date(expires).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div> : null}
        {!isPro ? (
          <div style={{ color: used >= 30 ? RED : MUTED, fontSize: 14, marginTop: 4 }}>
            Trades used this month: <b>{used} / 30</b>{used >= 30 ? ". Limit reached. Upgrade to keep adding trades." : ""}
          </div>
        ) : null}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
        <div style={{ ...card, marginBottom: 0 }}>
          <div style={{ fontWeight: 700, color: INK }}>Free</div>
          <div style={{ color: MUTED, fontSize: 14, marginTop: 4 }}>₹0</div>
          <ul style={{ paddingLeft: 18, color: INK, fontSize: 14, lineHeight: 1.6 }}>
            <li>30 trades per month</li>
            <li>1 screenshot per trade</li>
            <li>Dashboard and Analyse</li>
          </ul>
        </div>
        <div style={{ ...card, marginBottom: 0, borderColor: GREEN }}>
          <div style={{ fontWeight: 700, color: GREEN }}>Pro</div>
          <div style={{ color: MUTED, fontSize: 14, marginTop: 4 }}>₹{PRICE} per month</div>
          <ul style={{ paddingLeft: 18, color: INK, fontSize: 14, lineHeight: 1.6 }}>
            <li>Unlimited trades</li>
            <li>5 screenshots per trade</li>
            <li>CSV and PDF export</li>
            <li>Advanced features as they launch</li>
          </ul>
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, color: INK, marginBottom: 6 }}>Step 1: Pay ₹{PRICE} by UPI</div>
        <div style={{ color: MUTED, fontSize: 14 }}>UPI ID</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 4 }}>
          <code style={{ fontSize: 17, color: INK, background: "#F5F7FA", padding: "8px 12px", borderRadius: 8 }}>{UPI_ID}</code>
          <button type="button" onClick={copyUpi} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid " + BORDER, background: "#FFFFFF", color: INK, cursor: "pointer" }}>
            {copied ? "Copied" : "Copy"}
          </button>
          <a href={UPI_LINK} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid " + BORDER, background: "#FFFFFF", color: INK, textDecoration: "none" }}>Open UPI app</a>
        </div>
        <p style={{ color: MUTED, fontSize: 13, marginBottom: 0 }}>
          After paying, copy the UTR (transaction reference number) from your UPI app and submit it below. Payments are verified by hand, so access is not instant.
        </p>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, color: INK }}>Step 2: Submit your payment details</div>
        <label style={label}>UTR / transaction ID</label>
        <input style={input} value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g. 412345678901" />
        <label style={label}>Amount paid (₹)</label>
        <input style={input} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <label style={label}>Payment date</label>
        <input style={input} type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
        <label style={label}>Payment screenshot (optional, JPG, PNG or WebP, up to 5 MB)</label>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setProof(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
        {msg ? <p style={{ color: isError ? RED : GREEN, fontSize: 14 }}>{msg}</p> : null}
        <div style={{ marginTop: 14 }}>
          <button style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>
            {busy ? "Submitting..." : "Submit payment"}
          </button>
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, color: INK }}>Step 3: Pro starts automatically</div>
        <p style={{ color: MUTED, fontSize: 14 }}>When the admin approves your payment, Pro is switched on for your account for 30 days. Refresh this page to see it. Nothing else to do.</p>
        <p style={{ color: MUTED, fontSize: 13, marginBottom: 0 }}>Have a redeem code instead? <a href="/redeem" style={{ color: GREEN }}>Enter it here</a>.</p>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, color: INK, marginBottom: 8 }}>Your payment requests</div>
        {reqs.length === 0 ? (
          <div style={{ color: MUTED, fontSize: 14 }}>No payment requests yet.</div>
        ) : (
          reqs.map((r) => {
            const b = badge(r.status);
            return (
              <div key={r.id} style={{ borderTop: "1px solid " + BORDER, padding: "10px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ color: INK, fontSize: 14 }}>
                    <b>UTR {r.utr}</b> · ₹{r.amount.toLocaleString("en-IN")}
                  </div>
                  <span style={{ fontSize: 12, color: b.color, background: b.bg, borderRadius: 999, padding: "3px 10px" }}>{b.text}</span>
                </div>
                <div style={{ color: MUTED, fontSize: 13 }}>Paid on {r.payment_date}</div>
                {r.status === "rejected" && r.admin_note ? <div style={{ color: RED, fontSize: 13 }}>Reason: {r.admin_note}</div> : null}
                {r.status === "approved" ? <div style={{ color: GREEN, fontSize: 13 }}>Approved. Pro is active on your account.</div> : null}
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
