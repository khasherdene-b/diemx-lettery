"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ScratchRevealProps {
  children: React.ReactNode;
  /** Text printed on the foil. */
  label?: string;
  onReveal?: () => void;
  className?: string;
}

const BRUSH = 22;
const CLEAR_AT = 0.45;

/**
 * Gold foil over its children, scratched away with a finger or the mouse.
 * Keyboard users press Enter or Space on the foil to reveal at once.
 */
export function ScratchReveal({ children, label = "Маажиж ерөөлөө нээ", onReveal, className }: ScratchRevealProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);
  const [revealed, setRevealed] = useState(false);

  // Paint the foil to the size of the content.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const paint = () => {
      // Layout size, not the transformed box: the page may still be mid 3D turn.
      const width = wrap.offsetWidth;
      const height = wrap.offsetHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const accent = getComputedStyle(wrap).getPropertyValue("--lt-accent").trim() || "#f0c46a";
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, accent);
      g.addColorStop(0.45, "#fff6dc");
      g.addColorStop(0.55, accent);
      g.addColorStop(1, accent);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // a little glitter so it reads as foil, not a flat block
      ctx.fillStyle = "rgb(255 255 255 / 0.55)";
      for (let i = 0; i < Math.round((width * height) / 260); i++) {
        const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * width;
        const y = (Math.sin(i * 47.3 + 1) * 0.5 + 0.5) * height;
        ctx.fillRect(x, y, 1.2, 1.2);
      }
      ctx.fillStyle = getComputedStyle(wrap).getPropertyValue("--lt-accent-fg").trim() || "#1a1a1a";
      ctx.font = `600 15px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, width / 2, height / 2);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [label]);

  const reveal = () => {
    if (revealed) return;
    setRevealed(true);
    navigator.vibrate?.(30);
    onReveal?.();
  };

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const r = canvas.getBoundingClientRect();
    // Map from the on-screen box back to layout pixels.
    const p = {
      x: ((e.clientX - r.left) / r.width) * canvas.offsetWidth,
      y: ((e.clientY - r.top) / r.height) * canvas.offsetHeight,
    };
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineWidth = BRUSH * 2;
    ctx.beginPath();
    ctx.moveTo(last.current?.x ?? p.x, last.current?.y ?? p.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    last.current = p;
    if (++moves.current % 6 === 0 && cleared(canvas) > CLEAR_AT) reveal();
  };

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      {children}
      <motion.canvas
        ref={canvasRef}
        role="button"
        tabIndex={revealed ? -1 : 0}
        aria-label="Ерөөлийг нээх"
        aria-hidden={revealed || undefined}
        className="absolute inset-0 size-full cursor-grab touch-none rounded-xl focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none active:cursor-grabbing"
        initial={false}
        animate={revealed ? { opacity: 0, scale: 1.04, pointerEvents: "none" } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        onPointerDown={(e) => {
          e.stopPropagation(); // don't start the page swipe
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = true;
          last.current = null;
          scratch(e);
        }}
        onPointerMove={(e) => drawing.current && scratch(e)}
        onPointerUp={() => {
          drawing.current = false;
          if (canvasRef.current && cleared(canvasRef.current) > CLEAR_AT) reveal();
        }}
        onPointerCancel={() => (drawing.current = false)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            reveal();
          }
        }}
      />
    </div>
  );
}

/** Share of the foil already scratched off (sampled on a coarse grid). */
function cleared(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.width || !canvas.height) return 0;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let clear = 0;
  let total = 0;
  for (let i = 3; i < data.length; i += 4 * 24) {
    total++;
    if (data[i] < 40) clear++;
  }
  return total ? clear / total : 0;
}
