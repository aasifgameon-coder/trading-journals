"use client";

export default function ErrorPage(props: { error: Error; reset: () => void }) {
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card rise" style={{ width: "100%", maxWidth: 440, padding: 28, textAlign: "center" }}>
        <h1 style={{ margin: "0 0 6px" }}>Something went wrong</h1>
        <p className="muted" style={{ marginTop: 0 }}>Please try again. If it keeps happening, contact teamaasifrezabusiness@gmail.com.</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 16 }}>
          <button type="button" className="btn btn-primary" onClick={() => props.reset()}>Try again</button>
          <a href="/dashboard" className="btn">Dashboard</a>
        </div>
      </div>
    </main>
  );
}
