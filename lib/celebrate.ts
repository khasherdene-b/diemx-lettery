import type confettiType from "canvas-confetti";

/** canvas-confetti loads on first use, not with the page. */
let lib: Promise<typeof confettiType> | null = null;
const load = () => (lib ??= import("canvas-confetti").then((m) => m.default));

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Two-sided confetti burst with a few stars, e.g. when a link is created. */
export function burst(colors: string[]) {
  if (prefersReducedMotion()) return;
  const base = {
    spread: 70,
    ticks: 220,
    gravity: 0.9,
    decay: 0.93,
    startVelocity: 40,
    colors,
    zIndex: 100,
    disableForReducedMotion: true,
  } satisfies confettiType.Options;
  load().then((confetti) => {
    confetti({ ...base, particleCount: 70, angle: 60, origin: { x: 0.1, y: 0.75 } });
    confetti({ ...base, particleCount: 70, angle: 120, origin: { x: 0.9, y: 0.75 } });
    confetti({ ...base, particleCount: 28, spread: 140, shapes: ["star"], scalar: 1.3, origin: { x: 0.5, y: 0.45 } });
  });
}

/** Short fireworks show across the top of the screen. Returns a cleanup. */
export function fireworks(colors: string[], duration = 2400): () => void {
  if (prefersReducedMotion()) return () => {};
  const end = Date.now() + duration;
  let confetti: typeof confettiType | null = null;
  load().then((c) => (confetti = c));
  const id = window.setInterval(() => {
    if (!confetti) return;
    if (Date.now() > end) {
      window.clearInterval(id);
      return;
    }
    confetti({
      particleCount: 42,
      startVelocity: 26,
      spread: 360,
      ticks: 80,
      gravity: 0.55,
      scalar: 0.9,
      shapes: ["star", "circle"],
      colors,
      zIndex: 100,
      disableForReducedMotion: true,
      origin: { x: 0.12 + Math.random() * 0.76, y: 0.1 + Math.random() * 0.3 },
    });
  }, 340);
  return () => window.clearInterval(id);
}
