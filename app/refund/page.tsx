import { PRO_PRICE } from "@/lib/pricing";

const INK = "#182230";
const MUTED = "#667085";
const GREEN = "#0B7A4B";

const h2: React.CSSProperties = { fontSize: 18, color: INK, margin: "22px 0 6px" };
const p: React.CSSProperties = { fontSize: 15, color: "#344054", lineHeight: 1.65, margin: "0 0 8px" };

export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "28px 16px 48px" }}>
      <a href="/" style={{ color: GREEN, fontSize: 15 }}>← Home</a>
      <h1 style={{ fontSize: 28, color: INK, margin: "14px 0 4px" }}>Refund Policy</h1>
      <div style={{ color: MUTED, fontSize: 14 }}>Last updated: December 31, 2026</div>
      <h2 style={h2}>1. Pro plan</h2>
      <p style={p}>Pro costs ₹{PRO_PRICE} for 30 days and is paid by UPI. It does not renew automatically, so you will never be charged again unless you pay again yourself.</p>
      <h2 style={h2}>2. When we refund</h2>
      <p style={p}>We will refund the full amount if: you paid but Pro was not switched on within 48 hours of submitting your UTR and we cannot fix it, or you paid the same period twice by mistake.</p>
      <h2 style={h2}>3. When we do not refund</h2>
      <p style={p}>Once Pro has been switched on and you have used it, the payment for that 30-day period is not refundable. We also do not refund for accounts suspended for breaking the Terms.</p>
      <h2 style={h2}>4. How to ask</h2>
      <p style={p}>Email teamaasifrezabusiness@gmail.com from your registered address with your UTR and the payment date. Approved refunds are sent back to the same UPI account within 7 working days.</p>
      <p style={{ ...p, marginTop: 24, color: MUTED }}>
        <a href="/terms" style={{ color: GREEN }}>Terms</a> · <a href="/privacy" style={{ color: GREEN }}>Privacy</a> · <a href="/refund" style={{ color: GREEN }}>Refunds</a>
      </p>
    </main>
  );
}
