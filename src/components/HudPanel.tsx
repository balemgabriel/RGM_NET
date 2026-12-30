import type { ReactNode } from "react";

interface HudPanelProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  brackets?: boolean;
  code?: string;
  label?: string;
}

export function HudPanel({
  children,
  className = "",
  elevated = false,
  brackets = false,
  code,
  label,
}: HudPanelProps) {
  return (
    <section
      className={`hud-panel ${elevated ? "hud-panel-elevated" : ""} ${className}`}
    >
      {brackets && (
        <>
          <span className="hud-bracket-tl" />
          <span className="hud-bracket-tr" />
          <span className="hud-bracket-bl" />
          <span className="hud-bracket-br" />
        </>
      )}
      {(label || code) && (
        <header className="flex items-center justify-between gap-2 border-b border-[var(--cp-line)] px-3 py-1.5 text-[11px] hud-label">
          <span className="text-[var(--cp-cyan)]">{label ?? "//"}</span>
          {code && <span className="text-[var(--cp-dim)] num">{code}</span>}
        </header>
      )}
      {children}
    </section>
  );
}
