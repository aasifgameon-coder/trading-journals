"use client";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export default function Callback() {
  const [msg, setMsg] = useState("Verifying...");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) {
      setMsg("Link galat ya expire ho gaya. /login par jaake dobara try karo.");
      return;
    }
    getSupabase()
      .auth.exchangeCodeForSession(code)
      .then(({ error }) => {
        if (error) setMsg(error.message);
        else window.location.href = "/dashboard";
      });
  }, []);

  return <main style={{ maxWidth: 380, margin: "20vh auto", padding: 24 }}>{msg}</main>;
}
