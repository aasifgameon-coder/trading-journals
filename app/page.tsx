export default function Home() {
  const GREEN = "#16A36A";
  const INK = "#182230";
  const MUTED = "#667085";
  const BORDER = "#E5E7EB";

  const primary: React.CSSProperties = {
    padding: "12px 20px",
    borderRadius: 10,
    background: GREEN,
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: 600,
    textDecoration: "none",
    display: "inline-block",
  };
  const secondary: React.CSSProperties = {
    padding: "12px 20px",
    borderRadius: 10,
    border: "1px solid " + BORDER,
    background: "#FFFFFF",
    color: INK,
    fontSize: 16,
    fontWeight: 600,
    textDecoration: "none",
    display: "inline-block",
  };
  const card: React.CSSProperties = {
    background: "#FFFFFF",
    border: "1px solid " + BORDER,
    borderRadius: 14,
    padding: 16,
  };

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "40px 16px" }}>
      <h1 style={{ fontSize: 34, color: INK, margin: 0 }}>Trading Journals</h1>
      <p style={{ fontSize: 18, color: MUTED, marginTop: 10 }}>
        Record every trade, review your results, and find what really works for you.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
        <a href="/login" style={primary}>Sign up free</a>
        <a href="/login" style={secondary}>Log in</a>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginTop: 32 }}>
        <div style={card}>
          <div style={{ fontWeight: 700, color: INK }}>Trade journal</div>
          <div style={{ color: MUTED, fontSize: 14, marginTop: 4 }}>
            Log entries, exits, stop loss, target, notes and screenshots.
          </div>
        </div>
        <div style={card}>
          <div style={{ fontWeight: 700, color: INK }}>Dashboard</div>
          <div style={{ color: MUTED, fontSize: 14, marginTop: 4 }}>
            Net P&amp;L, win rate, planned R:R and more at a glance.
          </div>
        </div>
        <div style={card}>
          <div style={{ fontWeight: 700, color: INK }}>Analyse</div>
          <div style={{ color: MUTED, fontSize: 14, marginTop: 4 }}>
            See results by strategy, instrument, weekday and mistakes.
          </div>
        </div>
      </div>

      <div style={{ ...card, marginTop: 20 }}>
        <div style={{ fontWeight: 700, color: INK }}>Plans</div>
        <div style={{ color: MUTED, fontSize: 14, marginTop: 6, lineHeight: 1.6 }}>
          <b style={{ color: INK }}>Free:</b> ₹0, 30 trades per month, 1 screenshot per trade.
          <br />
          <b style={{ color: INK }}>Pro:</b> ₹149 per month, unlimited trades, 5 screenshots per trade, CSV and PDF export.
        </div>
      </div>

      <div style={{ marginTop: 32, paddingTop: 16, borderTop: "1px solid " + BORDER, fontSize: 14, color: MUTED }}>
        <a href="/terms" style={{ color: MUTED }}>Terms</a>
        {" · "}
        <a href="/privacy" style={{ color: MUTED }}>Privacy</a>
        {" · "}
        <a href="/refund" style={{ color: MUTED }}>Refunds</a>
        {" · "}
        <a href="mailto:teamaasifrezabusiness@gmail.com" style={{ color: MUTED }}>Contact</a>
      </div>
    </main>
  );
}
