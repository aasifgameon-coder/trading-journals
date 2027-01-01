"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import Icon from "@/components/Icon";

export default function AuthCallbackPage() {
  const [msg, setMsg] = useState("Verifying your email...");
  const [failed, setFailed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    async function run() {
      const supabase = getSupabase();
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          const sess = await supabase.auth.getSession();
          if (sess.data.session) {
            window.location.href = "/dashboard";
            return;
          }
          if (error.message.toLowerCase().indexOf("code verifier") >= 0 || error.message.indexOf("PKCE") >= 0) {
            setMsg("Your email is confirmed. Please log in to continue.");
            setConfirmed(true);
            return;
          }
          setMsg("Verification failed: " + error.message + ". Please try logging in.");
          setFailed(true);
          return;
        }
      }
      window.location.href = "/dashboard";
    }
    run();
  }, []);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 16, background: "var(--bg)" }}>
      <div className="card" style={{ width: "100%", maxWidth: 400, padding: 28, textAlign: "center" }}>
        <a href="/" className="brand" style={{ justifyContent: "center", marginBottom: 16 }}>
          <span className="brand-mark"><Icon name="trending" size={17} /></span>
          Trading Journals
        </a>
        <p className={failed ? "neg" : confirmed ? "pos" : "muted"} style={{ fontSize: 15, margin: "0 0 14px" }}>{msg}</p>
        {failed || confirmed ? <a href="/login" className="btn btn-primary">Go to log in</a> : null}
      </div>
    </main>
  );
}
