interface SegmentedBarProps {
  value: number;
  max: number;
  color?: "red" | "cyan" | "yellow";
  segments?: number;
}

const COLORS = {
  red: "var(--cp-yellow)",
  cyan: "var(--cp-cyan)",
  yellow: "var(--cp-red)",
};

export function SegmentedBar({
  value,
  max,
  color = "red",
  segments = 28,
}: SegmentedBarProps) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const filled = Math.round(ratio * segments);
  const active = COLORS[color];

  return (
    <div
      className="flex w-full items-center"
      style={{ gap: "2px" }}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          style={{
            width: "4px",
            height: "12px",
            flex: "1 1 4px",
            maxWidth: "10px",
            backgroundColor: i < filled ? active : "rgba(255,255,255,0.08)",
            boxShadow: i < filled ? `0 0 6px ${active}55` : "none",
          }}
        />
      ))}
    </div>
  );
}
