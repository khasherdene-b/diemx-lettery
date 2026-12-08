"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
}

interface SnowfallProps {
  /** Multiplier on flake count. */
  density?: number;
  /** RGB triplet, e.g. "255,255,255". */
  color?: string;
  /** Cover the viewport (true) or the nearest positioned parent (false). */
  fixed?: boolean;
  className?: string;
}

/** Lightweight canvas snowfall. Pauses in hidden tabs, off for reduced motion. */
export function Snowfall({ density = 1, color = "255,255,255", fixed = false, className }: SnowfallProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let t = 0;
    let flakes: Flake[] = [];

    const make = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -8,
      r: 0.6 + Math.random() * 2.3,
      vy: 0.25 + Math.random() * 0.8,
      vx: -0.15 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.6,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(170, (w * h) / 8500) * density);
      flakes = Array.from({ length: count }, () => make(true));
    };

    const tick = () => {
      t += 0.01;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * (0.6 + f.r / 3);
        f.x += f.vx + Math.sin(t * 2 + f.phase) * 0.35;
        if (f.y > h + 6) Object.assign(f, make(false));
        if (f.x > w + 6) f.x = -6;
        else if (f.x < -6) f.x = w + 6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color},${f.alpha})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [density, color]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none inset-0 h-full w-full", fixed ? "fixed" : "absolute", className)}
    />
  );
}
