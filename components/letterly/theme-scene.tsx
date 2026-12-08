"use client";

import { memo } from "react";
import type { ThemeId } from "@/lib/themes";

/** Deterministic 0..1 noise so particles keep their place across renders. */
const rnd = (i: number, salt = 1) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

type Vars = React.CSSProperties & Record<`--${string}`, string>;

export function Stars({ count = 26, top = 70 }: { count?: number; top?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const size = 1.5 + rnd(i, 2) * 2.5;
        return (
          <span
            key={i}
            className="fx-twinkle absolute rounded-full bg-white"
            style={
              {
                left: `${rnd(i, 1) * 100}%`,
                top: `${rnd(i, 3) * top}%`,
                width: size,
                height: size,
                boxShadow: size > 3 ? "0 0 6px rgb(255 255 255 / 0.8)" : undefined,
                "--d": `${2 + rnd(i, 4) * 3}s`,
                "--delay": `${-rnd(i, 5) * 4}s`,
              } as Vars
            }
          />
        );
      })}
    </>
  );
}

function Falling({ count, color, shape }: { count: number; color: string | string[]; shape: "dot" | "ribbon" }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const size = shape === "dot" ? 2 + rnd(i, 7) * 4 : 6 + rnd(i, 7) * 6;
        const c = Array.isArray(color) ? color[i % color.length] : color;
        return (
          <span
            key={i}
            className="fx-fall absolute -top-4"
            style={
              {
                left: `${rnd(i, 8) * 100}%`,
                width: shape === "dot" ? size : size * 0.45,
                height: size,
                background: c,
                borderRadius: shape === "dot" ? "999px" : "2px",
                opacity: 0.55 + rnd(i, 9) * 0.45,
                "--d": `${7 + rnd(i, 10) * 8}s`,
                "--delay": `${-rnd(i, 11) * 15}s`,
                "--drift": `${(rnd(i, 12) - 0.5) * 80}px`,
                "--spin": shape === "dot" ? "0deg" : `${360 + rnd(i, 13) * 540}deg`,
              } as Vars
            }
          />
        );
      })}
    </>
  );
}

function Pine({ x, scale, lights }: { x: string; scale: number; lights?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 130"
      className="absolute bottom-0"
      style={{ left: x, width: 100 * scale, height: 130 * scale }}
      aria-hidden="true"
    >
      <rect x="45" y="110" width="10" height="20" fill="#3a2a1a" />
      <path d="M50 0 80 45H64l26 35H70l30 35H0l30-35H10l26-35H20Z" fill="#0d3a2a" />
      {lights &&
        [
          [44, 36], [58, 50], [36, 64], [60, 74], [30, 92], [50, 98], [72, 96],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="2.6"
            className="fx-twinkle"
            fill={["#ffd36b", "#e0553f", "#8fd3ff"][i % 3]}
            style={{ "--d": `${1.4 + rnd(i, 21)}s`, "--delay": `${-rnd(i, 22) * 2}s`, transformBox: "fill-box", transformOrigin: "center" } as Vars}
          />
        ))}
    </svg>
  );
}

/** Ambient, theme-specific motion behind the letter. Purely decorative. */
export const ThemeScene = memo(function ThemeScene({ theme }: { theme: ThemeId }) {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {theme === "midnight" && (
        <>
          <Stars count={34} />
          <div
            className="absolute top-[17%] right-[8%] size-14 rounded-full bg-[#f6efd8] shadow-[0_0_40px_10px_rgb(246_239_216/0.25)]"
            style={{ boxShadow: "inset -10px -6px 0 0 rgb(0 0 0 / 0.08), 0 0 50px 12px rgb(246 239 216 / 0.22)" }}
          />
          <span
            className="fx-shoot absolute top-[12%] right-[8%] h-px w-28 origin-right bg-linear-to-l from-white to-transparent"
            style={{ "--d": "8s", "--delay": "2s" } as Vars}
          />
        </>
      )}

      {theme === "snow" && (
        <>
          <Falling count={46} color={["#ffffff", "#dbe8fb"]} shape="dot" />
          <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full">
            <path d="M0 30 Q60 6 130 26 T260 22 T400 18 V60 H0Z" fill="#ffffff" opacity=".85" />
          </svg>
        </>
      )}

      {theme === "pine" && (
        <>
          <Falling count={22} color="#ffffff" shape="dot" />
          <Pine x="-6%" scale={1.3} lights />
          <Pine x="18%" scale={0.8} />
          <Pine x="66%" scale={1} lights />
          <Pine x="84%" scale={1.5} lights />
        </>
      )}

      {theme === "champagne" && (
        <>
          {Array.from({ length: 28 }, (_, i) => {
            const size = 4 + rnd(i, 31) * 12;
            return (
              <span
                key={i}
                className="fx-rise absolute bottom-[-20px] rounded-full border border-[#f6dca6]/70 bg-[#f6dca6]/10"
                style={
                  {
                    left: `${rnd(i, 32) * 100}%`,
                    width: size,
                    height: size,
                    "--d": `${6 + rnd(i, 33) * 7}s`,
                    "--delay": `${-rnd(i, 34) * 12}s`,
                    "--drift": `${(rnd(i, 35) - 0.5) * 60}px`,
                  } as Vars
                }
              />
            );
          })}
          <Stars count={14} top={100} />
        </>
      )}

      {theme === "crimson" && (
        <>
          <Falling count={30} color={["#ffd59b", "#ffffff", "#f28a1e", "#ff9fb3"]} shape="ribbon" />
          {[
            [8, 170, 28, "#ffd59b"],
            [80, 210, 22, "#f6efe0"],
            [92, 140, 18, "#f28a1e"],
          ].map(([left, len, size, c], i) => (
            <div
              key={i}
              className="fx-swing absolute top-0"
              style={{ left: `${left}%`, "--d": `${3.5 + i}s`, "--delay": `${-i}s` } as Vars}
            >
              <div className="mx-auto w-px bg-white/40" style={{ height: len as number }} />
              <div
                className="rounded-full"
                style={{
                  width: size as number,
                  height: size as number,
                  background: `radial-gradient(circle at 32% 28%, #fff, ${c} 30%, color-mix(in oklab, ${c} 50%, black))`,
                }}
              />
            </div>
          ))}
        </>
      )}

      {theme === "aurora" && (
        <>
          <Stars count={22} top={60} />
          <div
            className="fx-aurora absolute -top-[10%] -left-[20%] h-[55%] w-[140%] rounded-[50%] opacity-60 blur-3xl"
            style={{ background: "linear-gradient(90deg, transparent, #4ff0c2, #6bb8ff, transparent)", "--d": "12s" } as Vars}
          />
          <div
            className="fx-aurora absolute top-[8%] -left-[30%] h-[40%] w-[150%] rounded-[50%] opacity-45 blur-3xl"
            style={{ background: "linear-gradient(90deg, transparent, #b98cff, #4ff0c2, transparent)", "--d": "16s", "--delay": "-6s" } as Vars}
          />
        </>
      )}
    </div>
  );
});
