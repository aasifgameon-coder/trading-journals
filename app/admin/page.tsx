"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PageShell from "@/components/PageShell";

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

function money(n: number): string {
  return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function when(s: string): string {
  return new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function Stat(props: { label: string; value: string; cls?: string }) {
  return (
    <div className="card kpi" style={{ padding: 14 }}>
      <div className="lab">{props.label}</div>
      <div className={"val num " + (props.cls ?? "")} style={{ fontSize: 22, marginTop: 4 }}>{props.value}</div>
    </div>
  );
}

function chip(status: string): { text: string; color: string; bg: string } {
  if (status === "approved") return { text: "APPROVED", color: "var(--brand-ink)", bg: "var(--brand-tint)" };
  if (status === "rejected") return { text: "REJECTED", color: "var(--loss)", bg: "var(--loss-tint)" };
  return { text: "PENDING", color: "#B54708", bg: "#FFF4DB" };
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
    if (state === "loading") return <PageShell active="admin"><p className="muted">Loading...</p></PageShell>;
  if (state === "denied")
    return (
      <PageShell active="dashboard">
        <div className="card" style={{ maxWidth: 440, margin: "8vh auto", textAlign: "center", padding: 28 }}>
          <h1 style={{ margin: "0 0 6px", fontSize: 24 }}>Access denied</h1>
          <p className="muted">This page is only for the admin.</p>
          <a href="/dashboard" className="btn">Back to dashboard</a>
        </div>
      </PageShell>
    );

  const shown = filter === "all" ? pays : pays.filter((p) => p.status === filter);

  return (
    <PageShell active="admin">
      <div className="page-head rise">
        <div>
          <h1>Admin</h1>
          <p>Check each payment against your bank or UPI app before approving.</p>
        </div>
        <button type="button" className="btn btn-sm" onClick={refreshAll}>Refresh</button>
      </div>

      {msg ? <p className={msg.startsWith("Done:") ? "pos" : "neg"} style={{ fontSize: 14 }}>{msg}</p> : null}

      {overview ? (
        <div className="grid rise" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", marginBottom: 14 }}>
          <Stat label="Total users" value={String(overview.total_users)} />
          <Stat label="Pro users" value={String(overview.pro_users)} cls="pos" />
          <Stat label="Free users" value={String(overview.free_users)} />
          <Stat label="Expired Pro" value={String(overview.expired_subs)} />
          <Stat label="Pending payments" value={String(overview.pending)} cls={overview.pending > 0 ? "neg" : ""} />
          <Stat label="Approved" value={String(overview.approved)} />
          <Stat label="Rejected" value={String(overview.rejected)} />
          <Stat label="Revenue this month" value={money(overview.monthly_revenue)} cls="pos" />
          <Stat label="Total revenue" value={money(overview.total_revenue)} cls="pos" />
        </div>
      ) : null}

      <div className="seg" role="tablist" style={{ marginBottom: 14 }}>
        <button type="button" className={tab === "payments" ? "on" : ""} onClick={() => setTab("payments")}>Payments</button>
        <button type="button" className={tab === "users" ? "on" : ""} onClick={() => setTab("users")}>Users</button>
        <button type="button" className={tab === "audit" ? "on" : ""} onClick={() => setTab("audit")}>Audit log</button>
      </div>

      {tab === "payments" ? (
        <>
          <div className="seg" style={{ marginBottom: 12 }}>
            {(["pending", "approved", "rejected", "all"] as const).map((f) => (
              <button key={f} type="button" className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                {f === "pending" ? "Pending" : f === "approved" ? "Approved" : f === "rejected" ? "Rejected" : "All"}
              </button>
            ))}
          </div>

          {shown.length === 0 ? <div className="card muted">No payments in this list.</div> : null}

          {shown.map((p) => {
            const code = codes[p.id];
            const c = chip(p.status);
            return (
              <div key={p.id} className="card rise" style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{p.email}</div>
                    <div style={{ fontSize: 14, marginTop: 2 }}>
                      UTR <b className="num">{p.utr}</b> · <b>{money(p.amount)}</b> · paid on {p.payment_date}
                    </div>
                    <div className="muted" style={{ fontSize: 13 }}>Submitted {when(p.created_at)}</div>
                  </div>
                  <span style={{ alignSelf: "flex-start", fontSize: 12, fontWeight: 700, color: c.color, background: c.bg, borderRadius: 999, padding: "3px 10px" }}>{c.text}</span>
                </div>

                {p.admin_note ? <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>Note: {p.admin_note}</div> : null}
                {code ? (
                  <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>
                    Code ending <b>{code.code_hint}</b> · {code.status}
                    {code.status === "unused" ? (
                      <button type="button" className="btn btn-sm" style={{ marginLeft: 8, color: "var(--loss)" }} disabled={busyId === code.id} onClick={() => revoke(code)}>Cancel code</button>
                    ) : null}
                  </div>
                ) : null}

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}>
                  {p.proof_path ? <button type="button" className="btn btn-sm" onClick={() => viewProof(p.proof_path as string)}>View proof</button> : <span className="neg" style={{ fontSize: 13 }}>No proof uploaded</span>}
                  {p.status === "pending" ? (
                    <>
                      <button type="button" className="btn btn-sm btn-primary" disabled={busyId === p.id} onClick={() => approve(p)}>
                        {busyId === p.id ? "Working..." : "Approve"}
                      </button>
                      <button type="button" className="btn btn-sm" style={{ color: "var(--loss)" }} disabled={busyId === p.id} onClick={() => { setRejectId(rejectId === p.id ? "" : p.id); setRejectNote(""); }}>Reject</button>
                    </>
                  ) : null}
                </div>

                {rejectId === p.id ? (
                  <div className="pop" style={{ marginTop: 10 }}>
                    <input className="f" value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Reason shown to the user, e.g. Payment not received" />
                    <button type="button" className="btn btn-sm" style={{ marginTop: 8, background: "var(--loss)", borderColor: "var(--loss)", color: "#FFFFFF" }} disabled={busyId === p.id} onClick={() => reject(p)}>Confirm reject</button>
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
            <input className="f" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email" />
            <button type="button" className="btn" onClick={() => loadUsers(search)}>Search</button>
          </div>
          {users.length === 0 ? <div className="card muted">No users found.</div> : null}
          {users.map((u) => (
            <div key={u.id} className="card" style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{u.email}</div>
                  <div className="muted" style={{ fontSize: 13 }}>
                    Joined {when(u.created_at)} · Plan: <b>{u.plan}</b>
                    {u.plan === "pro" && u.expires_at ? " until " + new Date(u.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}
                    {u.role === "admin" ? " · admin" : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className={u.status === "active" ? "pos" : "neg"} style={{ fontSize: 13, fontWeight: 700 }}>{u.status.toUpperCase()}</span>
                  {u.role !== "admin" ? (
                    u.status === "active" ? (
                      <button type="button" className="btn btn-sm" style={{ color: "var(--loss)" }} disabled={busyId === u.id} onClick={() => setStatus(u, "suspended")}>Suspend</button>
                    ) : (
                      <button type="button" className="btn btn-sm" disabled={busyId === u.id} onClick={() => setStatus(u, "active")}>Re-activate</button>
                    )
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </>
      ) : null}

      {tab === "audit" ? (
        <div className="card">
          {logs.length === 0 ? <div className="muted">No admin actions yet.</div> : null}
          {logs.map((l) => (
            <div key={l.id} style={{ borderTop: "1px solid var(--line)", padding: "8px 0", fontSize: 13 }}>
              <div>
                <b>{l.action}</b> {l.target_type ? "· " + l.target_type : ""}
              </div>
              <div className="muted">{when(l.created_at)}</div>
              {l.detail ? <div className="muted" style={{ wordBreak: "break-all" }}>{JSON.stringify(l.detail)}</div> : null}
            </div>
          ))}
        </div>
      ) : null}

      {proofUrl ? (
        <div
          onClick={() => setProofUrl("")}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 100 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={proofUrl} alt="Payment proof" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 8, background: "#FFFFFF" }} />
        </div>
      ) : null}
    </PageShell>
  );
}
