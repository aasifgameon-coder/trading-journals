"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Overview = {
  total_users: number;
  pro_users: number;
  free_users: number;
  expired_subs: number;
  pending: number;
  approved: number;
  rejected: number;
  total_revenue: number;
  monthly_revenue: number;
};
type Pay = { id: string; email: string; utr: string; amount: number; payment_date: string; proof_path: string | null; status: string; admin_note: string | null; created_at: string };
type Code = { id: string; payment_id: string; code_hint: string; status: string };
type UserRow = { id: string; email: string; role: string; status: string; created_at: string; plan: string; expires_at: string | null };
type Log = { id: number; action: string; target_type: string | null; target_id: string | null; detail: unknown; created_at: string };

const GREEN = "#0B7A4B";
const RED = "#DC2626";
const INK = "#182230";
const MUTED = "#667085";
const BORDER = "#E5E7EB";

const card: React.CSSProperties = { background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 16, marginBottom: 14 };
const smallBtn: React.CSSProperties = { padding: "7px 12px", borderRadius: 8, border: "1px solid " + BORDER, background: "#FFFFFF", color: INK, fontSize: 13, cursor: "pointer" };
const input: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "10px 12px", border: "1px solid " + BORDER, borderRadius: 10, fontSize: 15, background: "#FFFFFF", color: INK };

function money(n: number): string {
  return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function when(s: string): string {
  return new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function Stat(props: { label: string; value: string; color?: string }) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid " + BORDER, borderRadius: 14, padding: 14 }}>
      <div style={{ fontSize: 13, color: MUTED }}>{props.label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: props.color ?? INK, marginTop: 4 }}>{props.value}</div>
    </div>
  );
}

export default function AdminPage() {
  const [state, setState] = useState<"loading" | "denied" | "ok">("loading");
  const [tab, setTab] = useState<"payments" | "users" | "audit">("payments");
  const [msg, setMsg] = useState("");
  const [overview, setOverview] = useState<Overview | null>(null);

  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [pays, setPays] = useState<Pay[]>([]);
  const [codes, setCodes] = useState<Record<string, Code>>({});
  const [busyId, setBusyId] = useState("");
  const [rejectId, setRejectId] = useState("");
  const [rejectNote, setRejectNote] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [revealed, setRevealed] = useState<{ code: string; email: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);

  async function loadOverview() {
    const res = await getSupabase().rpc("admin_overview");
    if (res.error) return setMsg("Could not load overview: " + res.error.message);
    setOverview(res.data as Overview);
  }

  async function loadPays() {
    const supabase = getSupabase();
    const res = await supabase
      .from("payment_requests")
      .select("id,email,utr,amount,payment_date,proof_path,status,admin_note,created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (res.error) return setMsg("Could not load payments: " + res.error.message);
    const list = ((res.data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      email: String(r.email),
      utr: String(r.utr),
      amount: Number(r.amount),
      payment_date: String(r.payment_date),
      proof_path: r.proof_path ? String(r.proof_path) : null,
      status: String(r.status),
      admin_note: r.admin_note ? String(r.admin_note) : null,
      created_at: String(r.created_at),
    }));
    setPays(list);
    const cRes = await supabase.from("redeem_codes").select("id,payment_id,code_hint,status");
    const map: Record<string, Code> = {};
    for (const c of (cRes.data ?? []) as Record<string, unknown>[]) {
      map[String(c.payment_id)] = { id: String(c.id), payment_id: String(c.payment_id), code_hint: String(c.code_hint), status: String(c.status) };
    }
    setCodes(map);
  }

  async function loadUsers(q: string) {
    const supabase = getSupabase();
    let query = supabase.from("profiles").select("id,email,role,status,created_at").order("created_at", { ascending: false }).limit(50);
    if (q.trim()) query = query.ilike("email", "%" + q.trim() + "%");
    const res = await query;
    if (res.error) return setMsg("Could not load users: " + res.error.message);
    const profiles = (res.data ?? []) as Record<string, unknown>[];
    const subRes = await supabase.from("subscriptions").select("user_id,plan,expires_at");
    const subs = new Map<string, { plan: string; expires_at: string | null }>();
    for (const s of (subRes.data ?? []) as Record<string, unknown>[]) subs.set(String(s.user_id), { plan: String(s.plan), expires_at: s.expires_at ? String(s.expires_at) : null });
    setUsers(
      profiles.map((p) => {
        const sub = subs.get(String(p.id));
        const active = sub && sub.plan === "pro" && sub.expires_at && new Date(sub.expires_at) > new Date();
        return {
          id: String(p.id),
          email: String(p.email),
          role: String(p.role),
          status: String(p.status),
          created_at: String(p.created_at),
          plan: active ? "pro" : "free",
          expires_at: sub ? sub.expires_at : null,
        };
      })
    );
  }

  async function loadLogs() {
    const res = await getSupabase().from("admin_audit_logs").select("id,action,target_type,target_id,detail,created_at").order("created_at", { ascending: false }).limit(50);
    if (res.error) return setMsg("Could not load the audit log: " + res.error.message);
    setLogs(
      ((res.data ?? []) as Record<string, unknown>[]).map((r) => ({
        id: Number(r.id),
        action: String(r.action),
        target_type: r.target_type ? String(r.target_type) : null,
        target_id: r.target_id ? String(r.target_id) : null,
        detail: r.detail,
        created_at: String(r.created_at),
      }))
    );
  }

  useEffect(() => {
    async function init() {
      const supabase = getSupabase();
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        window.location.href = "/login";
        return;
      }
      const p = await supabase.from("profiles").select("role,status").eq("id", u.user.id).maybeSingle();
      const prof = p.data as { role: string; status: string } | null;
      if (!prof || prof.role !== "admin" || prof.status !== "active") {
        setState("denied");
        return;
      }
      setState("ok");
      await Promise.all([loadOverview(), loadPays(), loadUsers(""), loadLogs()]);
    }
    init();
  }, []);

  async function refreshAll() {
    await Promise.all([loadOverview(), loadPays(), loadUsers(search), loadLogs()]);
  }

    async function approve(p: Pay) {
    if (!window.confirm("Approve the payment of " + money(p.amount) + " from " + p.email + " (UTR " + p.utr + ")? Pro will switch on for this user immediately for 30 days. Check that the money has reached your UPI account first.")) return;
    setBusyId(p.id);
    setMsg("");
    const res = await getSupabase().rpc("admin_approve_and_activate", { p_payment_id: p.id, p_note: null });
    setBusyId("");
    if (res.error) return setMsg("Could not approve: " + res.error.message);
    setMsg("Done: Pro is now active for " + p.email + " until " + new Date(String(res.data)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + ".");
    await refreshAll();
    }

  async function reject(p: Pay) {
    const note = rejectNote.trim();
    if (!note) return setMsg("Write a reason for rejecting. The user will see it.");
    setBusyId(p.id);
    setMsg("");
    const res = await getSupabase().rpc("admin_reject_payment", { p_payment_id: p.id, p_note: note });
    setBusyId("");
    if (res.error) return setMsg("Could not reject: " + res.error.message);
    setRejectId("");
    setRejectNote("");
    await refreshAll();
  }

  async function revoke(c: Code) {
    if (!window.confirm("Cancel this unused code (ending in " + c.code_hint + ")? The user will not be able to use it.")) return;
    setBusyId(c.id);
    setMsg("");
    const res = await getSupabase().rpc("admin_revoke_code", { p_code_id: c.id });
    setBusyId("");
    if (res.error) return setMsg("Could not cancel the code: " + res.error.message);
    await refreshAll();
  }

  async function viewProof(path: string) {
    setMsg("");
    const res = await getSupabase().storage.from("payment-proofs").createSignedUrl(path, 300);
    if (res.error || !res.data) return setMsg("Could not open the proof: " + (res.error ? res.error.message : "unknown error"));
    setProofUrl(res.data.signedUrl);
  }

  async function setStatus(u: UserRow, status: "active" | "suspended") {
    const verb = status === "suspended" ? "Suspend" : "Re-activate";
    if (!window.confirm(verb + " " + u.email + "?")) return;
    setBusyId(u.id);
    setMsg("");
    const res = await getSupabase().rpc("admin_set_account_status", { p_user: u.id, p_status: status });
    setBusyId("");
    if (res.error) return setMsg("Could not change the account: " + res.error.message);
    await refreshAll();
  }

  async function copyCode() {
    if (!revealed) return;
    try {
      await navigator.clipboard.writeText(revealed.code);
      setCopied(true);
    } catch {
      setMsg("Could not copy automatically. Select the code and copy it manually.");
    }
  }
    if (state === "loading") return <main style={{ padding: 20, color: MUTED }}>Loading...</main>;
  if (state === "denied")
    return (
      <main style={{ maxWidth: 440, margin: "10vh auto", padding: 20 }}>
        <h1 style={{ color: INK }}>Access denied</h1>
        <p style={{ color: MUTED }}>This page is only for the admin.</p>
        <a href="/dashboard" style={{ color: GREEN }}>← Dashboard</a>
      </main>
    );

  const shown = filter === "all" ? pays : pays.filter((p) => p.status === filter);
  const tabBtn = (key: "payments" | "users" | "audit", text: string) => (
    <button
      key={key}
      onClick={() => setTab(key)}
      style={{ padding: "8px 16px", borderRadius: 999, border: "1px solid " + (tab === key ? INK : BORDER), background: tab === key ? INK : "#FFFFFF", color: tab === key ? "#FFFFFF" : INK, fontSize: 14, cursor: "pointer" }}
    >
      {text}
    </button>
  );

  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h1 style={{ fontSize: 24, color: INK, margin: 0 }}>Admin</h1>
        <a href="/dashboard" style={{ color: GREEN, fontSize: 15 }}>← Dashboard</a>
      </div>

      {revealed ? (
        <div style={{ ...card, marginTop: 14, borderColor: GREEN, background: "#F3FBF7" }}>
          <div style={{ fontWeight: 700, color: GREEN }}>Payment approved. Redeem code for {revealed.email}</div>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 1, color: INK, margin: "10px 0" }}>{revealed.code}</div>
          <div style={{ color: RED, fontSize: 14, marginBottom: 10 }}>This code is shown only once. Copy it and send it to the user now. It cannot be shown again.</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button style={smallBtn} onClick={copyCode}>{copied ? "Copied" : "Copy code"}</button>
            <a
              style={{ ...smallBtn, textDecoration: "none" }}
              href={"mailto:" + revealed.email + "?subject=" + encodeURIComponent("Your Trading Journals Pro code") + "&body=" + encodeURIComponent("Your payment is confirmed. Your redeem code is " + revealed.code + "\n\nGo to the Redeem page in the app and enter it to activate Pro for 30 days.")}
            >
              Email it to the user
            </a>
            <button
              style={smallBtn}
              onClick={() => {
                if (copied || window.confirm("Have you saved or sent the code? It will disappear.")) setRevealed(null);
              }}
            >
              Done, hide it
            </button>
          </div>
        </div>
      ) : null}

            {msg ? <p style={{ color: msg.startsWith("Done:") ? GREEN : RED, fontSize: 14 }}>{msg}</p> : null}

      {overview ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, margin: "14px 0" }}>
          <Stat label="Total users" value={String(overview.total_users)} />
          <Stat label="Pro users" value={String(overview.pro_users)} color={GREEN} />
          <Stat label="Free users" value={String(overview.free_users)} />
          <Stat label="Expired Pro" value={String(overview.expired_subs)} />
          <Stat label="Pending payments" value={String(overview.pending)} color={overview.pending > 0 ? "#B54708" : INK} />
          <Stat label="Approved" value={String(overview.approved)} />
          <Stat label="Rejected" value={String(overview.rejected)} />
          <Stat label="Revenue this month" value={money(overview.monthly_revenue)} color={GREEN} />
          <Stat label="Total revenue" value={money(overview.total_revenue)} color={GREEN} />
        </div>
      ) : null}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>
        {tabBtn("payments", "Payments")}
        {tabBtn("users", "Users")}
        {tabBtn("audit", "Audit log")}
        <button style={{ ...smallBtn, marginLeft: "auto" }} onClick={refreshAll}>Refresh</button>
      </div>

      {tab === "payments" ? (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            {(["pending", "approved", "rejected", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{ padding: "6px 12px", borderRadius: 999, border: "1px solid " + (filter === f ? GREEN : BORDER), background: filter === f ? "#E8F6EF" : "#FFFFFF", color: filter === f ? GREEN : INK, fontSize: 13, cursor: "pointer" }}
              >
                {f === "pending" ? "Pending" : f === "approved" ? "Approved" : f === "rejected" ? "Rejected" : "All"}
              </button>
            ))}
          </div>

          {shown.length === 0 ? <div style={{ ...card, color: MUTED }}>No payments in this list.</div> : null}

          {shown.map((p) => {
            const code = codes[p.id];
            return (
              <div key={p.id} style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 700, color: INK }}>{p.email}</div>
                    <div style={{ color: INK, fontSize: 14, marginTop: 2 }}>
                      UTR <b>{p.utr}</b> · <b>{money(p.amount)}</b> · paid on {p.payment_date}
                    </div>
                    <div style={{ color: MUTED, fontSize: 13 }}>Submitted {when(p.created_at)}</div>
                  </div>
                  <div style={{ fontSize: 13, color: p.status === "approved" ? GREEN : p.status === "rejected" ? RED : "#B54708", fontWeight: 600 }}>{p.status.toUpperCase()}</div>
                </div>

                {p.admin_note ? <div style={{ color: MUTED, fontSize: 13, marginTop: 6 }}>Note: {p.admin_note}</div> : null}
                {code ? (
                  <div style={{ color: MUTED, fontSize: 13, marginTop: 6 }}>
                    Code ending <b>{code.code_hint}</b> · {code.status}
                    {code.status === "unused" ? (
                      <button style={{ ...smallBtn, marginLeft: 8, color: RED }} disabled={busyId === code.id} onClick={() => revoke(code)}>Cancel code</button>
                    ) : null}
                  </div>
                ) : null}

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {p.proof_path ? <button style={smallBtn} onClick={() => viewProof(p.proof_path as string)}>View proof</button> : <span style={{ color: MUTED, fontSize: 13 }}>No proof uploaded</span>}
                  {p.status === "pending" ? (
                    <>
                      <button style={{ ...smallBtn, background: GREEN, color: "#FFFFFF", border: "1px solid " + GREEN }} disabled={busyId === p.id} onClick={() => approve(p)}>
                        {busyId === p.id ? "Working..." : "Approve"}
                      </button>
                      <button style={{ ...smallBtn, color: RED }} disabled={busyId === p.id} onClick={() => { setRejectId(rejectId === p.id ? "" : p.id); setRejectNote(""); }}>Reject</button>
                    </>
                  ) : null}
                </div>

                {rejectId === p.id ? (
                  <div style={{ marginTop: 10 }}>
                    <input style={input} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Reason shown to the user, e.g. Payment not received" />
                    <button style={{ ...smallBtn, marginTop: 8, background: RED, color: "#FFFFFF", border: "1px solid " + RED }} disabled={busyId === p.id} onClick={() => reject(p)}>Confirm reject</button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </>
      ) : null}

      {tab === "users" ? (
        <>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <input style={input} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email" />
            <button style={smallBtn} onClick={() => loadUsers(search)}>Search</button>
          </div>
          {users.length === 0 ? <div style={{ ...card, color: MUTED }}>No users found.</div> : null}
          {users.map((u) => (
            <div key={u.id} style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontWeight: 700, color: INK }}>{u.email}</div>
                  <div style={{ color: MUTED, fontSize: 13 }}>
                    Joined {when(u.created_at)} · Plan: <b>{u.plan}</b>
                    {u.plan === "pro" && u.expires_at ? " until " + new Date(u.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}
                    {u.role === "admin" ? " · admin" : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: u.status === "active" ? GREEN : RED }}>{u.status.toUpperCase()}</span>
                  {u.role !== "admin" ? (
                    u.status === "active" ? (
                      <button style={{ ...smallBtn, color: RED }} disabled={busyId === u.id} onClick={() => setStatus(u, "suspended")}>Suspend</button>
                    ) : (
                      <button style={smallBtn} disabled={busyId === u.id} onClick={() => setStatus(u, "active")}>Re-activate</button>
                    )
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </>
      ) : null}

      {tab === "audit" ? (
        <div style={card}>
          {logs.length === 0 ? <div style={{ color: MUTED }}>No admin actions yet.</div> : null}
          {logs.map((l) => (
            <div key={l.id} style={{ borderTop: "1px solid " + BORDER, padding: "8px 0", fontSize: 13 }}>
              <div style={{ color: INK }}>
                <b>{l.action}</b> {l.target_type ? "· " + l.target_type : ""}
              </div>
              <div style={{ color: MUTED }}>{when(l.created_at)}</div>
              {l.detail ? <div style={{ color: MUTED, wordBreak: "break-all" }}>{JSON.stringify(l.detail)}</div> : null}
            </div>
          ))}
        </div>
      ) : null}

      {proofUrl ? (
        <div
          onClick={() => setProofUrl("")}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={proofUrl} alt="Payment proof" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8, background: "#FFFFFF" }} />
        </div>
      ) : null}
    </main>
  );
}
