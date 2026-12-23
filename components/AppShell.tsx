"use client";
import type { ReactNode } from "react";
import { getSupabase } from "@/lib/supabase";
import Icon from "@/components/Icon";
import type { IconName } from "@/components/Icon";

export type NavKey = "dashboard" | "trades" | "analyse" | "export" | "plan" | "admin" | "add";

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

export default function AppShell(props: Props) {
  const pro = props.plan === "pro";
  const items: { key: NavKey; href: string; label: string; icon: IconName }[] = [
    { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: "dashboard" },
    { key: "trades", href: "/trades", label: "Trades", icon: "list" },
    { key: "analyse", href: "/analyse", label: "Analyse", icon: "chart" },
    { key: "export", href: "/export", label: "Export", icon: "download" },
    { key: "plan", href: "/upgrade", label: pro ? "My plan" : "Upgrade", icon: "zap" },
  ];
  if (props.isAdmin) items.push({ key: "admin", href: "/admin", label: "Admin", icon: "shield" });

  return (
    <div className="shell">
      <aside className="side">
        <a href="/dashboard" className="brand">
          <span className="brand-mark"><Icon name="trending" size={17} /></span>
          Trading Journals
        </a>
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
          <b title={props.email}>{props.email}</b>
          <span className={"plan-chip" + (pro ? " pro" : "")}>{pro ? "Pro" : "Free plan"}</span>
          <div>
            <button type="button" className="logout" onClick={logout}><Icon name="logout" size={16} />Log out</button>
          </div>
        </div>
      </aside>

      <div>
        <header className="top">
          <a href="/dashboard" className="brand">
            <span className="brand-mark"><Icon name="trending" size={17} /></span>
            Trading Journals
          </a>
          <details style={{ position: "relative" }}>
            <summary className="btn btn-ghost" style={{ listStyle: "none", padding: "8px 10px" }} aria-label="Menu">
              <span className={"plan-chip" + (pro ? " pro" : "")}>{pro ? "Pro" : "Free"}</span>
            </summary>
            <div className="card" style={{ position: "absolute", right: 0, top: 44, minWidth: 210, padding: 8, zIndex: 30 }}>
              <div style={{ padding: "6px 10px", fontSize: 12.5, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis" }}>{props.email}</div>
              <nav className="nav" style={{ marginTop: 0 }}>
                <a href="/export"><Icon name="download" size={18} />Export</a>
                {props.isAdmin ? <a href="/admin"><Icon name="shield" size={18} />Admin</a> : null}
              </nav>
              <button type="button" className="logout" style={{ padding: "8px 12px" }} onClick={logout}><Icon name="logout" size={16} />Log out</button>
            </div>
          </details>
        </header>

        <main className="main">{props.children}</main>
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
