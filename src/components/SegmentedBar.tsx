interface SegmentedBarProps {
  value: number;
  max: number;
  color?: "red" | "cyan" | "yellow";
  segments?: number;
}

const COLORS = {
  red: "var(--vermelho)",
  cyan: "var(--verde)",
  yellow: "var(--amarelo)",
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
      className="flex w-full items-center border-2 border-[var(--linha)] bg-black p-[2px]"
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
            backgroundColor: i < filled ? active : "var(--cinza)",
          }}
        />
      ))}
    </div>
  );
}
