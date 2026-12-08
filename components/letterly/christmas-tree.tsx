"use client";

import { motion } from "motion/react";

const tiers = [
  "M100 18 140 74H60Z",
  "M100 48 152 112H48Z",
  "M100 82 166 152H34Z",
  "M100 118 180 194H20Z",
];

const lights = [
  [92, 62], [112, 70], [80, 98], [104, 104], [126, 96], [70, 136], [96, 142], [122, 138], [142, 130],
  [58, 176], [84, 182], [110, 184], [136, 178], [160, 172],
];

/**
 * A fir that builds itself: tiers grow from the trunk up, the garland
 * draws on, bulbs pop in, then the star drops onto the top.
 */
export function ChristmasTree({ className, still = false }: { className?: string; still?: boolean }) {
  return (
    <svg viewBox="0 0 200 222" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tree-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f8a5a" />
          <stop offset="1" stopColor="#14503a" />
        </linearGradient>
      </defs>
      <motion.rect
        x="90" y="190" width="20" height="26" rx="2" fill="#5a3b22"
        initial={still ? false : { scaleY: 0 }} animate={{ scaleY: 1 }}
        style={{ transformBox: "fill-box", transformOrigin: "bottom" }}
        transition={{ duration: 0.3 }}
      />
      {[...tiers].reverse().map((d, i) => (
        <motion.path
          key={d}
          d={d}
          fill="url(#tree-g)"
          initial={still ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.15 + i * 0.12 }}
        />
      ))}
      <motion.path
        d="M78 72 Q102 86 124 70 M64 112 Q100 130 140 108 M50 150 Q100 172 154 146 M36 188 Q100 206 168 184"
        fill="none"
        stroke="var(--lt-accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
        initial={still ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, delay: 0.7, ease: "easeInOut" }}
      />
      {lights.map(([cx, cy], i) => (
        <motion.circle
          key={i}
          cx={cx}
          cy={cy}
          r="4"
          fill={["#ffd36b", "#e0553f", "#8fd3ff", "#ffffff"][i % 4]}
          initial={still ? false : { scale: 0 }}
          animate={still ? { scale: 1 } : { scale: [0, 1.5, 1], opacity: [1, 1, 0.55, 1] }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          transition={{
            scale: { delay: 1.1 + i * 0.05, duration: 0.35 },
            opacity: { delay: 1.6 + (i % 5) * 0.2, duration: 1.4, repeat: Infinity, repeatType: "mirror" },
          }}
        />
      ))}
      <motion.path
        d="M100 0l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L100 28.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8Z"
        fill="var(--lt-accent)"
        className={still ? undefined : "fx-glow"}
        initial={still ? false : { y: -40, scale: 0, rotate: -180 }}
        animate={{ y: 0, scale: 1, rotate: 0 }}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        transition={{ type: "spring", stiffness: 200, damping: 12, delay: 1.6 }}
      />
    </svg>
  );
}
