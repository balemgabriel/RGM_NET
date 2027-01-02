import type { ReactNode } from "react";

interface HudPanelProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  brackets?: boolean;
  code?: string;
  label?: string;
}

function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Janela de terminal: barra de título branca com nome de arquivo. */
export function HudPanel({
  children,
  className = "",
  elevated = false,
  code,
  label,
}: HudPanelProps) {
  const filename = label
    ? `${slug(label.replace(/^\/\/\s*/, "")) || "terminal"}.exe`
    : code
      ? `${slug(code) || "terminal"}.log`
      : null;

  return (
    <section
      className={`hud-panel ${elevated ? "hud-panel-elevated" : ""} ${className}`}
    >
      {(label || code) && (
        <header className="hud-window-bar hud-label">
          <span className="hud-window-title">{filename}</span>
          {label && code && <span className="hud-window-code">[{code}]</span>}
        </header>
      )}
      {children}
    </section>
  );
}
