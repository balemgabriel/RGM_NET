"use client";

import { useEffect, useRef } from "react";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

interface BitmapDitherProps {
  width?: number;
  height?: number;
  color?: string;
  corner?: "tl" | "tr" | "bl" | "br";
  cell?: number;
  className?: string;
}

/**
 * Degradê bitmap da identidade: pixels quadrados de 8px em matriz Bayer 4x4
 * saindo de um canto. Use como decoração — nunca atrás de texto.
 */
export function BitmapDither({
  width = 240,
  height = 64,
  color = "#eb0037",
  corner = "br",
  cell = 8,
  className = "",
}: BitmapDitherProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    const cx = corner === "tr" || corner === "br" ? width : 0;
    const cy = corner === "bl" || corner === "br" ? height : 0;
    const raio = Math.hypot(width, height);
    for (let y = 0; y * cell < height; y++) {
      for (let x = 0; x * cell < width; x++) {
        const v =
          1 - Math.hypot(x * cell + cell / 2 - cx, y * cell + cell / 2 - cy) / raio;
        if ((BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 < v) {
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }
  }, [width, height, color, corner, cell]);

  return (
    <canvas
      ref={canvasRef}
      className={`bitmap-dither ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
