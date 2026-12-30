"use client";
import type { JournalNo } from "@/lib/journal";

type Props = {
  current: JournalNo;
  pro: boolean;
  name2: string;
  onPick: (n: JournalNo) => void;
};

const row = (on: boolean): React.CSSProperties => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
  width: "100%",
  textAlign: "left",
  padding: "9px 12px",
  borderRadius: 10,
  border: 0,
  cursor: "pointer",
  fontSize: 14.5,
  fontWeight: 600,
  background: on ? "var(--brand-tint)" : "transparent",
  color: on ? "var(--brand-ink)" : "var(--text)",
});

export default function JournalPicker(props: Props) {
  const label2 = props.name2 || "Journal 2";
  return (
    <div style={{ padding: "4px 0" }}>
      <div style={{ padding: "4px 12px", fontSize: 11.5, fontWeight: 700, letterSpacing: 0.4, color: "var(--muted)", textTransform: "uppercase" }}>My journals</div>
      <button type="button" style={row(props.current === 1)} onClick={() => props.onPick(1)}>
        <span>Main journal</span>
        {props.current === 1 ? <span aria-hidden="true">✓</span> : null}
      </button>
      {props.pro ? (
        props.name2 ? (
          <button type="button" style={row(props.current === 2)} onClick={() => props.onPick(2)}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label2}</span>
            {props.current === 2 ? <span aria-hidden="true">✓</span> : null}
          </button>
        ) : (
          <a href="/profile" style={{ ...row(false), textDecoration: "none", color: "var(--brand-ink)", boxSizing: "border-box" }}>
            <span>+ Name your 2nd journal</span>
          </a>
        )
      ) : (
        <a href="/upgrade" style={{ display: "block", margin: "6px 8px 2px", padding: "10px 12px", borderRadius: 12, background: "var(--brand-tint)", color: "var(--brand-ink)", textDecoration: "none", fontSize: 13, lineHeight: 1.4 }}>
          <b style={{ display: "block", fontSize: 13.5 }}>Pro: 1 extra journal</b>
          Keep another account&apos;s trades in a separate journal. Tap to upgrade.
        </a>
      )}
    </div>
  );
}
