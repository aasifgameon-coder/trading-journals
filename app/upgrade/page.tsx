"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PageShell from "@/components/PageShell";
import Icon from "@/components/Icon";
import { PRO_PRICE } from "@/lib/pricing";

type Req = { id: string; utr: string; amount: number; payment_date: string; status: string; admin_note: string | null; created_at: string };

const UPI_ID = "rezaaasif@fam";
const PRICE = PRO_PRICE;
const UPI_LINK = "upi://pay?pa=" + UPI_ID + "&pn=Trading%20Journals&am=" + PRICE + "&cu=INR&tn=Trading%20Journals%20Pro";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function todayIST(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function badge(status: string): { text: string; color: string; bg: string } {
  if (status === "approved") return { text: "Approved", color: "var(--brand-ink)", bg: "var(--brand-tint)" };
  if (status === "rejected") return { text: "Rejected", color: "var(--loss)", bg: "var(--loss-tint)" };
  return { text: "Pending review", color: "#B54708", bg: "#FFF4DB" };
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
    if (!/^[0-9]{12}$/.test(cleanUtr)) return show("Enter the 12-digit UTR from your UPI app. It has numbers only, no letters or spaces.", true);
    if (!proof) return show("Please attach the screenshot of your payment.", true);
    if (!TYPES[proof.type]) return show("The proof must be a JPG, PNG or WebP image.", true);
    if (proof.size > MAX_BYTES) return show("The proof image is too large. The maximum size is 5 MB.", true);

    setBusy(true);
    const supabase = getSupabase();
    const proofPath = userId + "/" + Date.now() + "." + TYPES[proof.type];
    const up = await supabase.storage.from("payment-proofs").upload(proofPath, proof, { contentType: proof.type, upsert: false });
    if (up.error) {
      setBusy(false);
      return show("Could not upload the proof: " + up.error.message, true);
    }
    const ins = await supabase.from("payment_requests").insert({
      user_id: userId,
      email,
      utr: cleanUtr,
      amount: PRICE,
      payment_date: todayIST(),
      proof_path: proofPath,
      status: "pending",
    });
    if (ins.error) {
      await supabase.storage.from("payment-proofs").remove([proofPath]);
      setBusy(false);
      const m = ins.error.message;
      if (m.includes("payment_utr_unique")) return show("This UTR has already been submitted. If you think this is a mistake, contact support.", true);
      if (m.includes("INVALID_UTR")) return show("This is not a valid UTR. Enter the 12-digit number from your UPI app.", true);
      if (m.includes("PROOF_REQUIRED")) return show("Please attach the screenshot of your payment.", true);
      if (m.includes("TOO_MANY_PENDING")) return show("You already have 2 payments waiting for review. Please wait for the admin to check them.", true);
      if (m.includes("TOO_MANY_ATTEMPTS")) return show("Too many attempts today. Please try again tomorrow or contact support.", true);
      return show("Could not submit your request: " + m, true);
    }
    setUtr("");
    setProof(null);
    await loadReqs(userId);
    setBusy(false);
    show("Payment submitted. The admin will verify it, and Pro will switch on for your account automatically.", false);
  }
    if (loading) return <PageShell active="plan"><p className="muted">Loading...</p></PageShell>;

  const isPro = plan === "pro" && !!expires && new Date(expires) > new Date();

  return (
    <PageShell active="plan">
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <div className="page-head rise">
          <div>
            <h1>{isPro ? "My plan" : "Upgrade to Pro"}</h1>
            <p>Pay by UPI. Pro switches on after the admin checks your payment.</p>
          </div>
        </div>

        <div className="card rise" style={{ marginBottom: 14 }}>
          <div className="muted" style={{ fontSize: 13, fontWeight: 600 }}>Your plan</div>
          <div style={{ fontSize: 24, fontWeight: 800 }} className={isPro ? "pos" : ""}>{isPro ? "Pro" : "Free"}</div>
          {isPro && expires ? <div className="muted" style={{ fontSize: 14 }}>Active until {new Date(expires).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div> : null}
          {!isPro ? (
            <div className={used >= 30 ? "neg" : "muted"} style={{ fontSize: 14, marginTop: 4 }}>
              Trades used this month: <b>{used} / 30</b>{used >= 30 ? ". Limit reached. Upgrade to keep adding trades." : ""}
            </div>
          ) : null}
        </div>

        <div className="grid rise" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", marginBottom: 14 }}>
          <div className="card">
            <b>Free</b>
            <div className="muted" style={{ fontSize: 14, marginTop: 2 }}>₹0</div>
            <ul className="ticks">
              <li><Icon name="check" size={17} />30 trades per month</li>
              <li><Icon name="check" size={17} />1 screenshot per trade</li>
              <li><Icon name="check" size={17} />Dashboard and Analyse</li>
            </ul>
          </div>
          <div className="card plan pro" style={{ padding: 18 }}>
            <b className="pos">Pro</b>
            <div className="muted" style={{ fontSize: 14, marginTop: 2 }}>₹{PRICE} for 30 days</div>
            <ul className="ticks">
              <li><Icon name="check" size={17} />Unlimited trades</li>
              <li><Icon name="check" size={17} /><span><b>1 extra journal</b> for another account, with its own dashboard</span></li>
              <li><Icon name="check" size={17} />5 screenshots per trade</li>
              <li><Icon name="check" size={17} />CSV and PDF export</li>
            </ul>
          </div>
        </div>

        <div className="card rise" style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Step 1: Pay ₹{PRICE} by UPI</div>
          <div className="muted" style={{ fontSize: 13 }}>UPI ID</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 6 }}>
            <code style={{ fontSize: 17, background: "var(--soft)", padding: "8px 12px", borderRadius: 8 }}>{UPI_ID}</code>
            <button type="button" className="btn btn-sm" onClick={copyUpi}>{copied ? "Copied" : "Copy"}</button>
            <a href={UPI_LINK} className="btn btn-sm">Open UPI app</a>
          </div>
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>
            After paying, copy the 12-digit UTR (transaction reference number) from your UPI app and take a screenshot of the payment. Payments are verified by hand, so access is not instant.
          </p>
        </div>

        <div className="card rise" style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700 }}>Step 2: Submit your payment details</div>
          <label className="fl" style={{ marginTop: 14 }}>UTR / transaction ID (12 digits)</label>
          <input className="f" value={utr} inputMode="numeric" maxLength={12} onChange={(e) => setUtr(e.target.value.replace(/[^0-9]/g, ""))} placeholder="e.g. 412345678901" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
            <div>
              <label className="fl">Amount (fixed)</label>
              <input className="f" style={{ background: "var(--soft)", color: "var(--muted)" }} value={"₹" + PRICE} readOnly />
            </div>
            <div>
              <label className="fl">Payment date (today)</label>
              <input className="f" style={{ background: "var(--soft)", color: "var(--muted)" }} value={todayIST()} readOnly />
            </div>
          </div>
          <label className="fl" style={{ marginTop: 14 }}>Payment screenshot (required, JPG, PNG or WebP, up to 5 MB)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setProof(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
          {msg ? <p className={isError ? "neg" : "pos"} style={{ fontSize: 14 }}>{msg}</p> : null}
          <div style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-primary" style={{ opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={submit}>
              {busy ? "Submitting..." : "Submit payment"}
            </button>
          </div>
        </div>

        <div className="card rise" style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700 }}>Step 3: Pro starts automatically</div>
          <p className="muted" style={{ fontSize: 14 }}>When the admin approves your payment, Pro is switched on for your account for 30 days. Refresh this page to see it. Nothing else to do.</p>
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Have a redeem code instead? <a href="/redeem">Enter it here</a>.</p>
        </div>

        <div className="card rise" style={{ marginBottom: 24 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Your payment requests</div>
          {reqs.length === 0 ? (
            <div className="muted" style={{ fontSize: 14 }}>No payment requests yet.</div>
          ) : (
            reqs.map((r) => {
              const b = badge(r.status);
              return (
                <div key={r.id} style={{ borderTop: "1px solid var(--line)", padding: "10px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <div style={{ fontSize: 14 }}>
                      <b>UTR {r.utr}</b> · ₹{r.amount.toLocaleString("en-IN")}
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: b.color, background: b.bg, borderRadius: 999, padding: "3px 10px" }}>{b.text}</span>
                  </div>
                  <div className="muted" style={{ fontSize: 13 }}>Paid on {r.payment_date}</div>
                  {r.status === "rejected" && r.admin_note ? <div className="neg" style={{ fontSize: 13 }}>Reason: {r.admin_note}</div> : null}
                  {r.status === "approved" ? <div className="pos" style={{ fontSize: 13 }}>Approved. Pro is active on your account.</div> : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </PageShell>
  );
}
