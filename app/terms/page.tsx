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
      <h1 style={{ fontSize: 28, color: INK, margin: "14px 0 4px" }}>Terms of Service</h1>
      <div style={{ color: MUTED, fontSize: 14 }}>Last updated: December 31, 2026</div>
      <h2 style={h2}>1. About Trading Journals</h2>
      <p style={p}>Trading Journals is a tool for recording and reviewing your own trades. It shows statistics and charts based on the data you enter. It is not a broker, and it does not place trades.</p>
      <h2 style={h2}>2. Not financial advice</h2>
      <p style={p}>Nothing on this site is investment, trading, tax or legal advice. Statistics such as win rate, profit factor or R:R describe your past entries only and do not predict future results. Trading involves risk of loss, and all trading decisions are yours.</p>
      <h2 style={h2}>3. Your account</h2>
      <p style={p}>You must give a valid email address and keep your login secure. You are responsible for the data you enter and for activity on your account. We may suspend an account that is used to abuse the service, attempt to bypass limits, or submit false payment details.</p>
      <h2 style={h2}>4. Plans and payment</h2>
      <p style={p}>The Free plan allows 30 trades per month and 1 screenshot per trade. The Pro plan costs ₹{PRO_PRICE} for 30 days and allows unlimited trades, one extra journal for a second trading account, up to 5 screenshots per trade, and CSV and PDF export.</p>
      <p style={p}>Payment is made by UPI to the ID shown on the Upgrade page. After paying, you submit the UTR (transaction reference). We check the payment by hand, and Pro is switched on for 30 days after approval. Pro does not renew automatically. Prices and features may change for future periods.</p>
      <h2 style={h2}>5. Fair use</h2>
      <p style={p}>Do not upload unlawful content, try to access other users&apos; data, or attempt to break or overload the service. Screenshots you upload should be your own trading screenshots.</p>
      <h2 style={h2}>6. Availability</h2>
      <p style={p}>We work to keep the service running, but it is provided as is, without a guarantee of uninterrupted access. We may change or stop features with reasonable notice where possible.</p>
      <h2 style={h2}>7. Limits of liability</h2>
      <p style={p}>To the extent allowed by law, we are not liable for trading losses, or for indirect losses arising from your use of the service. Keep your own backup of important records, for example with the CSV export.</p>
      <h2 style={h2}>8. Contact</h2>
      <p style={p}>Questions about these terms: teamaasifrezabusiness@gmail.com.</p>
      <p style={{ ...p, marginTop: 24, color: MUTED }}>
        <a href="/terms" style={{ color: GREEN }}>Terms</a> · <a href="/privacy" style={{ color: GREEN }}>Privacy</a> · <a href="/refund" style={{ color: GREEN }}>Refunds</a>
      </p>
    </main>
  );
}
