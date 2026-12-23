"use client";
import { useEffect, useRef, useState } from "react";

const INSTAGRAM = "aasifrezafx";

// A small round button next to the brand name. Opens a card about the person who built Trading Journals.
export default function CreatorBadge() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent | TouchEvent) {
      if (box.current && e.target instanceof Node && !box.current.contains(e.target)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} style={{ position: "relative", flex: "none" }}>
      <button
        type="button"
        aria-label="About the creator"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{ width: 28, height: 28, padding: 0, borderRadius: "50%", border: "2px solid var(--brand)", background: "#fff", cursor: "pointer", overflow: "hidden", display: "block" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/creator.jpg" alt="" width={24} height={24} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </button>
      {open ? (
        <div className="card pop" role="dialog" aria-label="About the creator" style={{ position: "absolute", left: 0, top: 38, width: "min(330px, 86vw)", padding: 18, zIndex: 60, transformOrigin: "top left", boxShadow: "0 20px 50px rgba(16,24,40,0.18)" }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/creator.jpg" alt="Aasif Reza" width={64} height={64} style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", flex: "none" }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, color: "var(--ink)" }}>Aasif Reza</div>
              <div className="muted" style={{ fontSize: 13 }}>Founder, Trading Journals</div>
            </div>
          </div>
          <p style={{ margin: "14px 0 0", fontSize: 14, lineHeight: 1.55, color: "var(--text)", fontWeight: 400, whiteSpace: "normal" }}>
            I am a trader, entrepreneur and the founder of Trading Journals. With a passion for financial markets and technology, I built this platform to help traders track their performance, understand their mistakes and grow with discipline. My vision is to make trading more structured, transparent and data-driven for every trader.
          </p>
          <a href={"https://instagram.com/" + INSTAGRAM} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{ marginTop: 14 }}>
            Instagram @{INSTAGRAM}
          </a>
        </div>
      ) : null}
    </div>
  );
}
