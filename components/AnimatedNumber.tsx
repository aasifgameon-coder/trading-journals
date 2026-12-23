"use client";
import { useEffect, useRef, useState } from "react";

// Smoothly counts from the previous value to the new one. Skips the animation for reduced motion.
export default function AnimatedNumber(props: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(props.value);
  const from = useRef(props.value);
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = from.current;
    const end = props.value;
    if (reduce || start === end) {
      setShown(end);
      from.current = end;
      return;
    }
    const t0 = performance.now();
    const dur = 650;
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      setShown(start + (end - start) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = end;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [props.value]);
  return <>{props.format(shown)}</>;
}
