export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card rise" style={{ width: "100%", maxWidth: 440, padding: 28, textAlign: "center" }}>
        <div className="num" style={{ fontSize: 56, fontWeight: 800, color: "var(--brand)", lineHeight: 1 }}>404</div>
        <h1 style={{ margin: "10px 0 6px" }}>Page not found</h1>
        <p className="muted" style={{ marginTop: 0 }}>The page you are looking for does not exist or has moved.</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 16 }}>
          <a href="/dashboard" className="btn btn-primary">Go to dashboard</a>
          <a href="/" className="btn">Home</a>
        </div>
      </div>
    </main>
  );
}
