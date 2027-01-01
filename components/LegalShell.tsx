import Icon from "@/components/Icon";

export type LegalSection = { h: string; p: string[] };

export default function LegalShell(props: { title: string; updated: string; sections: LegalSection[] }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <header style={{ borderBottom: "1px solid var(--line)", background: "#fff" }}>
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <a href="/" className="brand">
            <span className="brand-mark"><Icon name="trending" size={17} /></span>
            Trading Journals
          </a>
          <a href="/login" className="btn btn-sm btn-ghost">Log in</a>
        </div>
      </header>
      <main style={{ maxWidth: 760, margin: "0 auto", padding: "28px 16px 56px" }}>
        <h1 style={{ fontSize: 30, margin: "0 0 4px", color: "var(--ink)", letterSpacing: "-0.02em" }}>{props.title}</h1>
        <div className="muted" style={{ fontSize: 14, marginBottom: 18 }}>Last updated: {props.updated}</div>
        <div className="card" style={{ padding: "8px 24px 22px" }}>
          {props.sections.map((s, i) => (
            <section key={i}>
              <h2 style={{ fontSize: 17, margin: "22px 0 6px", color: "var(--ink)" }}>{i + 1}. {s.h}</h2>
              {s.p.map((t, j) => (
                <p key={j} style={{ fontSize: 15, lineHeight: 1.65, margin: "0 0 8px", color: "var(--text)" }}>{t}</p>
              ))}
            </section>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 14, marginTop: 20, textAlign: "center" }}>
          <a href="/terms" style={{ color: "var(--brand-ink)" }}>Terms</a> · <a href="/privacy" style={{ color: "var(--brand-ink)" }}>Privacy</a> · <a href="/refund" style={{ color: "var(--brand-ink)" }}>Refunds</a> · <a href="/" style={{ color: "var(--brand-ink)" }}>Home</a>
        </p>
      </main>
    </div>
  );
}
