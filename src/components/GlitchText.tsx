"use client";

import { useEffect, useState } from "react";

const CHARS = "X7#9A0F$/\\<>[]";

export function GlitchText({
  value,
  className = "",
  durationMs = 200,
}: {
  value: string | number;
  className?: string;
  durationMs?: number;
}) {
  const finalText = String(value);
  const [display, setDisplay] = useState(finalText);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(finalText);
      return;
    }

    const steps = 5;
    const interval = Math.max(20, Math.floor(durationMs / steps));
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      if (step >= steps) {
        window.clearInterval(timer);
        setDisplay(finalText);
        return;
      }
      setDisplay(
        finalText
          .split("")
          .map((ch) => (ch === " " ? " " : CHARS[Math.floor(Math.random() * CHARS.length)]))
          .join("")
      );
    }, interval);

    return () => window.clearInterval(timer);
  }, [finalText, durationMs]);

  return <span className={`num ${className}`}>{display}</span>;
}
