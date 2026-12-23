"use client";

import { useEffect, useRef } from "react";
import type { SceneMode } from "@/lib/types";

interface SnowCanvasProps {
  enabled: boolean;
  scene: SceneMode;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
  wobble: number;
}

/**
 * Natural drifting snowfall on dark night scene, gentle warm fireplace embers/motes in fireplace scene.
 */
export function SnowCanvas({ enabled, scene }: SnowCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = parent.clientWidth || 800;
    let h = parent.clientHeight || 800;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = parent.clientWidth || window.innerWidth;
      h = parent.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const isFireplace = scene === "fireplace";
    const total = isFireplace
      ? 24
      : Math.min(82, Math.max(42, Math.floor((w * h) / 14000)));

    const flakes: Flake[] = Array.from({ length: total }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: isFireplace ? 1.1 + Math.random() * 1.9 : 1.3 + Math.random() * 2.5,
      vy: isFireplace
        ? -(0.2 + Math.random() * 0.45)
        : 0.45 + Math.random() * 0.85,
      vx: -0.22 + Math.random() * 0.44,
      alpha: isFireplace
        ? 0.25 + Math.random() * 0.42
        : 0.35 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      wobble: 0.22 + Math.random() * 0.32,
    }));

    const fillRgb = isFireplace ? "255, 206, 132" : "245, 243, 236";
    let t = 0;

    const tick = () => {
      t += 0.012;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(t + f.phase) * f.wobble;
        if (isFireplace && f.y < -8) {
          f.y = h + 8;
          f.x = Math.random() * w * 0.55;
        } else if (!isFireplace && f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        }
        if (f.x > w + 8) f.x = -8;
        if (f.x < -8) f.x = w + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${fillRgb}, ${f.alpha.toFixed(3)})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [enabled, scene]);

  if (!enabled) return null;

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 w-full h-full"
    />
  );
}
