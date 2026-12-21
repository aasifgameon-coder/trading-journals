const INK = "#182230";
const MUTED = "#667085";
const GREEN = "#0B7A4B";

const h2: React.CSSProperties = { fontSize: 18, color: INK, margin: "22px 0 6px" };
const p: React.CSSProperties = { fontSize: 15, color: "#344054", lineHeight: 1.65, margin: "0 0 8px" };

export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "28px 16px 48px" }}>
      <a href="/" style={{ color: GREEN, fontSize: 15 }}>← Home</a>
      <h1 style={{ fontSize: 28, color: INK, margin: "14px 0 4px" }}>Privacy Policy</h1>
      <div style={{ color: MUTED, fontSize: 14 }}>Last updated: December 22, 2026</div>
      <h2 style={h2}>1. What we collect</h2>
      <p style={p}>Account data: your email address and login details. Trading data: the trades, notes, strategies, accounts and screenshots you enter. Payment data: the UTR, amount, payment date, and the payment screenshot if you upload one. Basic technical data needed to keep you signed in.</p>
      <h2 style={h2}>2. How we use it</h2>
      <p style={p}>To run your journal, show your statistics, check your payments, switch on Pro, and prevent abuse. We do not sell your data and we do not show advertising.</p>
      <h2 style={h2}>3. Who can see it</h2>
      <p style={p}>Your trades, notes and screenshots are visible only to you. The site admin can see account details and payment records (email, UTR, amount, date, proof image) in order to verify payments and support you.</p>
      <h2 style={h2}>4. Where it is stored</h2>
      <p style={p}>Your data is stored with our infrastructure providers: Supabase (database, login and file storage) and Vercel (website hosting). Files are kept in private storage and are shared only through short-lived links.</p>
      <h2 style={h2}>5. Keeping and deleting data</h2>
      <p style={p}>We keep your data while your account is active. You can export your trades as CSV with Pro. To have your account and data deleted, email teamaasifrezabusiness@gmail.com from your registered address. Payment records may be kept for accounting and fraud checks.</p>
      <h2 style={h2}>6. Security</h2>
      <p style={p}>Access to data is restricted per user in the database, and admin actions are logged. No online service is perfectly secure, so please use a strong, unique password.</p>
      <h2 style={h2}>7. Changes and contact</h2>
      <p style={p}>We may update this policy and will change the date above when we do. Questions: teamaasifrezabusiness@gmail.com.</p>
      <p style={{ ...p, marginTop: 24, color: MUTED }}>
        <a href="/terms" style={{ color: GREEN }}>Terms</a> · <a href="/privacy" style={{ color: GREEN }}>Privacy</a> · <a href="/refund" style={{ color: GREEN }}>Refunds</a>
      </p>
    </main>
  );
}
