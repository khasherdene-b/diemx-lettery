"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { ChristmasTree } from "@/components/letterly/christmas-tree";
import { Countdown } from "@/components/letterly/countdown";
import { Logo } from "@/components/letterly/logo";
import { chunky, extrude } from "@/components/letterly/styles";
import { Stars, ThemeScene } from "@/components/letterly/theme-scene";
import { NEXT_YEAR, YEAR } from "@/lib/letter";
import type { ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-10 text-white">
      <a
        href="#editor"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-night"
      >
        Захиа бичих хэсэг рүү шилжих
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="/" className="rounded-sm focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none">
          <Logo />
        </a>
        <a
          href="#editor"
          className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-medium transition-colors hover:border-white hover:bg-white hover:text-night focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          Захиа бичих
        </a>
      </div>
    </header>
  );
}

const recipients = ["Ээждээ", "Найздаа", "Хайртдаа", "Аавдаа", "Багшдаа", "Дүүдээ"];

/** Mandarin sticker whose word softly cross-fades every few seconds. */
function RotatingWord() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % recipients.length), 3400);
    return () => window.clearInterval(id);
  }, [reduce]);

  return (
    <motion.span
      layout
      transition={{ layout: { type: "spring", stiffness: 320, damping: 30 } }}
      style={{ rotate: -2 }}
      className="relative inline-flex overflow-hidden rounded-[18px] bg-primary px-4 pt-0.5 pb-1.5 text-night shadow-[0_5px_0_0_#b65d06] sm:rounded-[22px] sm:px-5"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={recipients[i]}
          initial={{ opacity: 0, filter: "blur(6px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="block"
        >
          {recipients[i]}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

/** A headline line that rises out of its own baseline. */
function Line({ children, delay }: { children: React.ReactNode; delay: number }) {
  return (
    <span className="-my-2 block overflow-hidden py-2">
      <motion.span
        className="block"
        initial={{ y: "115%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.8, ease, delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Deep night with two slow pools of light (mandarin and violet) and a few
 * stars. Wraps the header and the hero so they read as one surface.
 */
function NightSky({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden rounded-b-[32px] bg-night sm:rounded-b-[48px]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="fx-aurora absolute -top-[30%] right-[-20%] h-[90%] w-[70%] rounded-full opacity-50 blur-[110px]"
          style={{ background: "radial-gradient(closest-side, #f28a1e, transparent)", "--d": "18s" } as React.CSSProperties}
        />
        <div
          className="fx-aurora absolute bottom-[-35%] left-[-15%] h-[90%] w-[65%] rounded-full opacity-55 blur-[120px]"
          style={{ background: "radial-gradient(closest-side, #5b4fe0, transparent)", "--d": "22s", "--delay": "-8s" } as React.CSSProperties}
        />
        <Stars count={40} top={100} />
      </div>
      {children}
    </div>
  );
}

export function Hero({ onDemo }: { onDemo: () => void }) {
  return (
    <section className="text-white">
      <NightSky>
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-24 pb-20 lg:grid-cols-[1fr_420px] lg:gap-12 lg:pt-28 lg:pb-24">
        <div>
          <h1 className="font-display text-[clamp(26px,8.6vw,36px)] leading-[1.1] font-extrabold tracking-[-0.025em] whitespace-nowrap sm:text-[54px] lg:text-[62px]">
            <span className="sr-only">Хайртай хүндээ хэлж амжаагүй үгээ захиа болго</span>
            <span aria-hidden="true">
              <motion.span
                className="mb-3 block origin-bottom-left sm:mb-4"
                initial={{ opacity: 0, scale: 0.6, rotate: -12 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.05 }}
              >
                <RotatingWord />
              </motion.span>
              {/* Phones get a shorter middle line */}
              <span className="sm:hidden">
                <Line delay={0.15}>хэлж амжаагүй</Line>
                <Line delay={0.25}>үгээ захиа болго</Line>
              </span>
              <span className="hidden sm:block">
                <Line delay={0.15}>хэлж амжаагүй үгээ</Line>
                <Line delay={0.25}>захиа болго</Line>
              </span>
            </span>
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.5 }}
          >
            <p className="mt-7 max-w-[48ch] text-lg leading-relaxed text-night-fg">
              Хэлэх гэсэн үгээ шинэ жилийн захиа болгоорой. Ганц холбоосоор илгээхэд л болно.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-4 gap-y-4">
              <a
                href="#editor"
                className={cn(
                  chunky,
                  "inline-flex h-13 items-center bg-primary px-7 text-base font-semibold text-night hover:bg-[#ff9d3a] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-night focus-visible:outline-none",
                )}
              >
                Захиа бичих
              </a>
              <button
                type="button"
                onClick={onDemo}
                className="inline-flex h-13 items-center rounded-full border border-white/30 px-6 text-base font-medium transition-colors hover:border-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                Жишээ захиа үзэх
              </button>
            </div>
            <ul className="mt-10 grid max-w-md gap-1.5 text-[15px] text-night-fg">
              <li>Бүртгүүлэх шаардлагагүй.</li>
              <li>Захиа таны төхөөрөмж дээр шифрлэгддэг тул бид уншиж чадахгүй.</li>
              <li>Нууц үгээр шифрлэгдэж, зөвхөн хүлээн авагч уншина.</li>
            </ul>
            <Countdown className="mt-7 text-[15px] text-night-fg" />
          </motion.div>
        </div>

        <CardStack onOpen={onDemo} />
      </div>
      </NightSky>
    </section>
  );
}

const stack: { theme: ThemeId; rotate: number; x: number; y: number }[] = [
  { theme: "crimson", rotate: -9, x: -46, y: 26 },
  { theme: "aurora", rotate: 8, x: 46, y: 14 },
];

/**
 * Three letters fanned out like cards. The front one is a tiny live letter:
 * the tree builds itself and 2027 flips in. It tilts toward the pointer.
 */
function CardStack({ onOpen }: { onOpen: () => void }) {
  const reduce = useReducedMotion();
  const rx = useSpring(useMotionValue(0), { stiffness: 110, damping: 14 });
  const ry = useSpring(useMotionValue(0), { stiffness: 110, damping: 14 });

  return (
    <div
      className="relative mx-auto grid h-[440px] w-full max-w-[420px] place-items-center perspective-[1200px] sm:h-[480px]"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 16);
        rx.set(((e.clientY - r.top) / r.height - 0.5) * -12);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      <motion.div className="relative h-[380px] w-[250px] sm:h-[420px] sm:w-[276px]" style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}>
        {stack.map((c, i) => (
          <motion.div
            key={c.theme}
            data-letter-theme={c.theme}
            aria-hidden="true"
            className="letter-bg-live absolute inset-0 isolate overflow-hidden rounded-[26px] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7)] ring-1 ring-white/10"
            initial={{ opacity: 0, rotate: 0, x: 0, y: 40 }}
            animate={{ opacity: 1, rotate: c.rotate, x: c.x, y: c.y }}
            transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.3 + i * 0.12 }}
            style={{ translateZ: -40 - i * 10 }}
          >
            <ThemeScene theme={c.theme} />
          </motion.div>
        ))}

        <motion.button
          type="button"
          onClick={onOpen}
          data-letter-theme="midnight"
          aria-label="Жишээ захиа нээх"
          className="letter-bg-live group absolute inset-0 isolate flex flex-col items-center overflow-hidden rounded-[26px] px-6 pt-8 pb-6 text-center shadow-[0_40px_80px_-30px_rgb(0_0_0/0.85)] ring-1 ring-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          initial={{ opacity: 0, y: 60, rotateX: 30 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ type: "spring", stiffness: 80, damping: 14, delay: 0.15 }}
          whileHover={{ y: -6 }}
          whileTap={{ scale: 0.98 }}
          style={{ translateZ: 30 }}
        >
          <ThemeScene theme="midnight" />
          <span className="text-[13px] font-medium" style={{ color: "var(--lt-accent)" }}>
            Чамд захиа ирлээ
          </span>
          <ChristmasTree still={!!reduce} className="mt-4 w-[112px] sm:w-[126px]" />
          <span
            className="mt-3 flex font-display text-[54px] leading-none font-semibold perspective-[600px] sm:text-[60px]"
            style={{ color: "var(--lt-accent)", textShadow: extrude }}
          >
            {String(NEXT_YEAR)
              .split("")
              .map((d, i) => (
                <motion.span
                  key={i}
                  className="inline-block"
                  initial={reduce ? false : { rotateX: 100, opacity: 0 }}
                  animate={{ rotateX: 0, opacity: 1 }}
                  style={{ transformOrigin: "50% 100%" }}
                  transition={{ type: "spring", stiffness: 150, damping: 13, delay: 1.9 + i * 0.12 }}
                >
                  {d}
                </motion.span>
              ))}
          </span>
          <span className="mt-4 font-serif text-[21px] leading-tight text-letter-fg">Шинэ оны мэнд хүргэе!</span>
          <span
            className="mt-auto inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold transition-[filter] group-hover:brightness-110"
            style={{ background: "var(--lt-accent)", color: "var(--lt-accent-fg)" }}
          >
            Жишээ захиа нээх
          </span>
        </motion.button>
      </motion.div>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <Logo className="text-[15px] text-foreground" />
        <span>{YEAR} оныг дулаахан болгосон хүмүүст зориулав.</span>
      </div>
    </footer>
  );
}
