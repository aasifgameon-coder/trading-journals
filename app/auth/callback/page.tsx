"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const [msg, setMsg] = useState("Verifying your email...");

  useEffect(() => {
    async function run() {
      const supabase = getSupabase();
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setMsg("Verification failed: " + error.message + ". Please try logging in.");
          return;
        }
      }
      window.location.href = "/dashboard";
    }
    run();
  }, []);

  return <main style={{ padding: 20, color: "#667085" }}>{msg}</main>;
}
