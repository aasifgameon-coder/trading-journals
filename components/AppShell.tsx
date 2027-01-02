"use client";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { getSupabase } from "@/lib/supabase";
import Icon from "@/components/Icon";
import CreatorBadge from "@/components/CreatorBadge";
import JournalPicker from "@/components/JournalPicker";
import ResetJournal from "@/components/ResetJournal";
import { getJournal, setJournal, resetJournal } from "@/lib/journal";
import type { JournalNo } from "@/lib/journal";
import type { IconName } from "@/components/Icon";

export type NavKey = "dashboard" | "trades" | "analyse" | "calendar" | "export" | "plan" | "admin" | "add" | "profile";

type Props = {
  active: NavKey;
  email: string;
  plan: string;
  isAdmin?: boolean;
  children: ReactNode;
};

async function logout() {
  await getSupabase().auth.signOut();
  window.location.href = "/login";
}

function Avatar(props: { url: string; name: string; email: string; size: number }) {
  const letter = (props.name || props.email || "?").trim().charAt(0).toUpperCase();
  const s = props.size;
  if (props.url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={props.url} alt="" width={s} height={s} style={{ width: s, height: s, borderRadius: "50%", objectFit: "cover", display: "block", flex: "none" }} />;
  }
  return (
    <span style={{ width: s, height: s, borderRadius: "50%", background: "var(--brand-tint)", color: "var(--brand-ink)", display: "grid", placeItems: "center", fontWeight: 800, fontSize: s * 0.42, flex: "none" }}>{letter}</span>
  );
}

export default function AppShell(props: Props) {
  const pro = props.plan === "pro";
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [name2, setName2] = useState("");
  const [expires, setExpires] = useState<string | null>(null);
  const [journal, setJournalState] = useState<JournalNo>(1);

  useEffect(() => {
    if (!pro) resetJournal();
    setJournalState(pro ? getJournal() : 1);
  }, [pro]);

  useEffect(() => {
    async function loadProfile() {
      try {
        const supabase = getSupabase();
        const { data: u } = await supabase.auth.getUser();
        if (!u.user) return;
        const subRes = await supabase.from("subscriptions").select("plan,expires_at").eq("user_id", u.user.id).maybeSingle();
        const sd = subRes.data as { plan: string; expires_at: string | null } | null;
        if (sd && sd.plan === "pro" && sd.expires_at) setExpires(sd.expires_at);
        const res = await supabase.from("user_profiles").select("full_name,avatar_path,second_journal_name").eq("user_id", u.user.id).maybeSingle();
        if (!res.data) return;
        const row = res.data as { full_name: string | null; avatar_path: string | null; second_journal_name: string | null };
        setName(row.full_name ?? "");
        setName2(row.second_journal_name ?? "");
        if (row.avatar_path) {
          const signed = await supabase.storage.from("avatars").createSignedUrl(row.avatar_path, 3600);
          if (signed.data && signed.data.signedUrl) setAvatarUrl(signed.data.signedUrl);
        }
      } catch {
        // The profile is optional, so the menu works without it.
      }
    }
    loadProfile();
  }, []);

  const items: { key: NavKey; href: string; label: string; icon: IconName }[] = [
    { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: "dashboard" },
    { key: "trades", href: "/trades", label: "Trades", icon: "list" },
    { key: "analyse", href: "/analyse", label: "Analyse", icon: "chart" },
    { key: "calendar", href: "/calendar", label: "Calendar", icon: "calendar" },
    { key: "export", href: "/export", label: "Export", icon: "download" },
    { key: "plan", href: "/upgrade", label: pro ? "My plan" : "Upgrade", icon: "zap" },
  ];
  const journalLabel = journal === 2 ? (name2 || "Journal 2") : "Main journal";
  function pick(n: JournalNo) {
    if (n === journal) return;
    setJournal(n);
  }
  const endMs = expires ? new Date(expires).getTime() : 0;
  const daysLeft = endMs ? Math.ceil((endMs - Date.now()) / 86400000) : 0;
  let banner = "";
  if (endMs && endMs > Date.now() && daysLeft <= 3) {
    banner = daysLeft <= 1 ? "Your Pro ends today or tomorrow. Renew to keep unlimited trades and your extra journal." : "Your Pro ends in " + daysLeft + " days. Renew to keep unlimited trades and your extra journal.";
  } else if (endMs && endMs <= Date.now()) {
    banner = "Your Pro has ended. Renew to get unlimited trades, export and your extra journal back. Your data is safe.";
  }
  if (props.isAdmin) items.push({ key: "admin", href: "/admin", label: "Admin", icon: "shield" });

  return (
    <div className="shell">
      <aside className="side">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <a href="/dashboard" className="brand">
            <span className="brand-mark"><Icon name="trending" size={17} /></span>
            Trading Journals
          </a>
          <CreatorBadge />
        </div>
        <a href="/trades/new" className="btn btn-primary add"><Icon name="plus" size={18} />Add trade</a>
        <nav className="nav" aria-label="Main">
          {items.map((it) => (
            <a key={it.key} href={it.href} className={props.active === it.key ? "on" : ""} aria-current={props.active === it.key ? "page" : undefined}>
              <Icon name={it.icon} size={19} />
              {it.label}
            </a>
          ))}
        </nav>
        <div className="side-foot">
          <div style={{ margin: "0 -8px 10px" }}>
            <JournalPicker current={journal} pro={pro} name2={name2} onPick={pick} />
          </div>
          <a href="/profile" title="My profile" style={{ display: "flex", alignItems: "center", gap: 10, padding: 8, margin: "0 -8px", borderRadius: 12, textDecoration: "none", background: props.active === "profile" ? "var(--soft)" : "transparent" }}>
            <Avatar url={avatarUrl} name={name} email={props.email} size={38} />
            <span style={{ minWidth: 0 }}>
              <b title={props.email} style={{ display: "block", color: "var(--ink)", fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name || props.email}</b>
              <span className={"plan-chip" + (pro ? " pro" : "")}>{pro ? "Pro" : "Free plan"}</span>
            </span>
          </a>
          <div>
            <ResetJournal pro={pro} name2={name2} />
            <button type="button" className="logout" onClick={logout}><Icon name="logout" size={16} />Log out</button>
          </div>
        </div>
      </aside>

      <div>
        <header className="top">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <a href="/dashboard" className="brand">
              <span className="brand-mark"><Icon name="trending" size={17} /></span>
              Trading Journals
            </a>
            <CreatorBadge />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {pro ? <span className="tag" title="Journal you are viewing" style={{ background: journal === 2 ? "var(--brand-tint)" : "var(--soft)", color: journal === 2 ? "var(--brand-ink)" : "var(--muted)", maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{journalLabel}</span> : null}
            <a href="/export" className="btn btn-sm btn-ghost" aria-label="Export" style={{ padding: "8px 10px" }}><Icon name="download" size={18} /></a>
            <details style={{ position: "relative" }}>
              <summary aria-label="Profile menu" style={{ listStyle: "none", cursor: "pointer", display: "block" }}>
                <Avatar url={avatarUrl} name={name} email={props.email} size={34} />
              </summary>
              <div className="card" style={{ position: "absolute", right: 0, top: 44, minWidth: 220, padding: 8, zIndex: 30 }}>
                <div style={{ padding: "6px 10px", fontSize: 12.5, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {name ? <b style={{ display: "block", color: "var(--ink)", fontSize: 14 }}>{name}</b> : null}
                  {props.email} · {pro ? "Pro" : "Free"}
                </div>
                <div style={{ borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)", margin: "4px 0" }}>
                  <JournalPicker current={journal} pro={pro} name2={name2} onPick={pick} />
                </div>
                <nav className="nav" style={{ marginTop: 0 }}>
                  <a href="/profile"><Icon name="book" size={18} />My profile</a>
                  <a href="/calendar"><Icon name="calendar" size={18} />Calendar</a>
                  <a href="/export"><Icon name="download" size={18} />Export</a>
                  {props.isAdmin ? <a href="/admin"><Icon name="shield" size={18} />Admin</a> : null}
                </nav>
                <ResetJournal pro={pro} name2={name2} />
                <button type="button" className="logout" style={{ padding: "8px 12px" }} onClick={logout}><Icon name="logout" size={16} />Log out</button>
              </div>
            </details>
          </div>
        </header>

        <main className="main">
          {banner && props.active !== "plan" ? (
            <div className="rise" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", background: "#FFF4DB", border: "1px solid #F5D9A0", color: "#7A4A06", borderRadius: 12, padding: "10px 14px", marginBottom: 14, fontSize: 14 }}>
              <span>{banner}</span>
              <a href="/upgrade" className="btn btn-sm btn-primary">Renew Pro</a>
            </div>
          ) : null}
          {props.children}
        </main>
      </div>

      <nav className="tabbar" aria-label="Main">
        <a href="/dashboard" className={props.active === "dashboard" ? "on" : ""}><Icon name="dashboard" size={21} />Home</a>
        <a href="/trades" className={props.active === "trades" ? "on" : ""}><Icon name="list" size={21} />Trades</a>
        <a href="/trades/new" aria-label="Add trade"><span className="fab"><Icon name="plus" size={22} /></span></a>
        <a href="/analyse" className={props.active === "analyse" ? "on" : ""}><Icon name="chart" size={21} />Analyse</a>
        <a href="/upgrade" className={props.active === "plan" ? "on" : ""}><Icon name="zap" size={21} />{pro ? "Plan" : "Upgrade"}</a>
      </nav>
    </div>
  );
}
