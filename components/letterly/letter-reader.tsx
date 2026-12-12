"use client";

import {
  animate as animateValue,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type PanInfo,
} from "motion/react";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronDown, PenLine, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChristmasTree } from "@/components/letterly/christmas-tree";
import { Envelope } from "@/components/letterly/envelope";
import { MotifIcon } from "@/components/letterly/logo";
import { ScratchReveal } from "@/components/letterly/scratch-reveal";
import { chunky, extrude } from "@/components/letterly/styles";
import { ThemeScene } from "@/components/letterly/theme-scene";
import { burst, fireworks } from "@/lib/celebrate";
import { NEXT_YEAR, YEAR, type Letter } from "@/lib/letter";
import { getTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

const STEPS = 4;
const stepNames = ["Дугтуй", "Гарчиг", "Захиа", "Хүсэл"];

interface LetterReaderProps {
  letter: Letter;
  /** compact: live preview panel; full: recipient page & preview modal. */
  variant?: "compact" | "full";
  onClose?: () => void;
  onCreate?: () => void;
  /** Listen to ← / → on the window (only for the one reader on screen). */
  keyboard?: boolean;
  /** Jump to this page when it changes (the editor points at the field being typed in). */
  follow?: { step: number; at: number } | null;
  className?: string;
}

/** Pages turn like a card in 3D: in from one side, out the other. */
const slide = {
  enter: (dir: number) => ({ opacity: 0, rotateY: dir * 65, x: dir * 60, scale: 0.92 }),
  center: { opacity: 1, rotateY: 0, x: 0, scale: 1 },
  exit: (dir: number) => ({ opacity: 0, rotateY: dir * -65, x: dir * -60, scale: 0.92 }),
};


const rise = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
});

export function LetterReader({
  letter,
  variant = "compact",
  onClose,
  onCreate,
  keyboard = false,
  follow = null,
  className,
}: LetterReaderProps) {
  const [[step, dir], setStepState] = useState<[number, number]>([0, 1]);
  const [opening, setOpening] = useState(false);
  const openTimer = useRef<number | undefined>(undefined);
  const theme = getTheme(letter.theme);
  const full = variant === "full";
  const reduce = useReducedMotion();
  /** Choreography delays collapse to zero for people who prefer less motion. */
  const at = (t: number) => (reduce ? 0 : full ? t : t * 0.4); // the editor preview is snappier

  // Gentle 3D tilt that follows the pointer.
  const tiltX = useSpring(useMotionValue(0), { stiffness: 120, damping: 14 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 120, damping: 14 });
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    tiltY.set(((e.clientX - r.left) / r.width - 0.5) * 10);
    tiltX.set(((e.clientY - r.top) / r.height - 0.5) * -8);
  };
  const resetTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  // Hold-to-break wax seal: 0 → 1 while the pointer stays down.
  const seal = useMotionValue(0);
  const hold = useRef<ReturnType<typeof animateValue> | null>(null);

  const go = useCallback((target: number) => {
    window.clearTimeout(openTimer.current);
    hold.current?.stop();
    seal.set(0);
    setOpening(false);
    setStepState(([current]) => {
      const next = Math.max(0, Math.min(STEPS - 1, target));
      return [next, next >= current ? 1 : -1];
    });
  }, [seal]);
  const next = useCallback(() => go(step + 1), [go, step]);
  const prev = useCallback(() => go(step - 1), [go, step]);

  const openEnvelope = () => {
    if (opening) return;
    setOpening(true);
    openTimer.current = window.setTimeout(() => go(1), 1100);
  };
  useEffect(() => () => window.clearTimeout(openTimer.current), []);

  const startHold = (e: React.PointerEvent) => {
    if (opening) return;
    e.stopPropagation(); // holding is not swiping
    hold.current?.stop();
    hold.current = animateValue(seal, 1, {
      duration: 0.9 * (1 - seal.get()),
      ease: "linear",
      onComplete: () => {
        navigator.vibrate?.(35);
        openEnvelope();
      },
    });
  };
  const endHold = () => {
    if (seal.get() >= 1) return;
    hold.current?.stop();
    hold.current = animateValue(seal, 0, { duration: 0.25 });
  };

  // Pages reached because the editor moved focus stay quiet (no fireworks
  // while someone is typing their wish); any direct interaction re-arms them.
  const quiet = useRef(false);
  useEffect(() => {
    if (!follow) return;
    quiet.current = true;
    go(follow.step);
  }, [follow, go]);

  // Fireworks when the final page is reached.
  useEffect(() => {
    if (step !== STEPS - 1 || quiet.current) return;
    // Wait for the tree to finish building before the sky lights up.
    let stop: (() => void) | undefined;
    const id = window.setTimeout(() => {
      stop = fireworks([...theme.swatch.slice(1), "#ffffff", "#ffe8a3"]);
    }, 1800);
    return () => {
      window.clearTimeout(id);
      stop?.();
    };
  }, [step, theme]);

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      quiet.current = false;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, next, prev]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) next();
    else if (info.offset.x > 60 || info.velocity.x > 400) prev();
  };

  const to = letter.to.trim() || "Найз минь";
  const from = letter.from.trim() || "Чамайг санадаг нэгэн";

  return (
    <div
      data-letter-theme={letter.theme}
      className={cn(
        "letter-bg-live relative isolate flex flex-col overflow-hidden",
        full ? "h-[min(780px,92dvh)] rounded-2xl" : "h-[640px] rounded-[22px]",
        className,
      )}
      onPointerDownCapture={() => (quiet.current = false)}
      onKeyDownCapture={() => (quiet.current = false)}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTilt}
    >
      <ThemeScene theme={letter.theme} />

      {/* top bar */}
      <div className="flex h-9 shrink-0 items-center justify-between px-4 pt-4 text-[13px] text-letter-muted sm:px-5 sm:pt-5">
        <span>{YEAR} оны захиа</span>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="grid size-9 place-items-center rounded-full bg-current/10 transition-colors hover:bg-current/20 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none"
          >
            <X className="size-4 text-letter-fg" aria-hidden="true" />
          </button>
        ) : (
          <MotifIcon motif={theme.motif} className="size-4" style={{ color: "var(--lt-accent)" }} />
        )}
      </div>

      {/* progress */}
      <div className="mt-3 flex shrink-0 gap-1.5 px-4 sm:mt-4 sm:px-5" role="tablist" aria-label="Захианы хэсгүүд">
        {stepNames.map((name, i) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={i === step}
            aria-label={`${i + 1}-р хэсэг: ${name}`}
            onClick={() => go(i)}
            className="relative h-1 flex-1 overflow-hidden rounded-full bg-current/20 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none"
          >
            <motion.span
              className="absolute inset-y-0 left-0 rounded-full"
              style={{ background: "var(--lt-accent)" }}
              initial={false}
              animate={{ width: i <= step ? "100%" : "0%" }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            />
          </button>
        ))}
      </div>

      {/* story */}
      <motion.div
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden perspective-[1100px]"
        style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: "preserve-3d" }}
      >
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section
            key={step}
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: dir > 0 ? "0% 50%" : "100% 50%", backfaceVisibility: "hidden" }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            dragDirectionLock
            onDragEnd={onDragEnd}
            className={cn(
              "flex min-h-0 flex-1 touch-pan-y flex-col items-center justify-center-safe overflow-y-auto overscroll-contain px-4 py-4 text-center select-none sm:px-6 sm:py-6",
              full && "sm:px-10",
            )}
            aria-live="polite"
          >
            {step === 0 && (
              <>
                <Kicker>Чамд захиа ирлээ</Kicker>
                <motion.button
                  type="button"
                  // Pointer: hold to break the seal. Keyboard (detail 0): opens straight away.
                  onClick={(e) => e.detail === 0 && openEnvelope()}
                  onPointerDown={startHold}
                  onPointerUp={endHold}
                  onPointerLeave={endHold}
                  onPointerCancel={endHold}
                  onContextMenu={(e) => e.preventDefault()}
                  disabled={opening}
                  aria-label="Дугтуйг нээх"
                  className="mt-6 mb-2 -rotate-2 touch-none rounded-xl select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none"
                  whileHover={opening ? undefined : { scale: 1.03, rotate: 0 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <motion.div
                    animate={opening || reduce ? { y: 0, rotate: 0 } : { y: [0, -10, 0], rotate: [0, 1.5, 0] }}
                    transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <Envelope open={opening} seal={seal} className={full ? "w-64 sm:w-80 [@media(max-height:720px)]:w-52" : "w-60"} />
                  </motion.div>
                </motion.button>
                <motion.p
                  {...rise(at(0.5))}
                  className={cn("mb-4 text-[13px] text-letter-muted transition-opacity", opening && "opacity-0")}
                >
                  Дугтуй дээр удаан дараад нээгээрэй
                </motion.p>
                <motion.h2 {...rise(at(0.1))} className="max-w-full font-serif text-[34px] leading-[1.15] font-medium break-words sm:text-[38px]">
                  {to}
                </motion.h2>
                <motion.p {...rise(at(0.2))} className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-letter-muted">
                  Чамд хэлэх гэсэн хэдэн үг байна.
                </motion.p>
                <motion.div {...rise(at(0.3))}>
                  <ReaderButton onClick={openEnvelope} disabled={opening}>
                    {opening ? "Нээж байна…" : "Захиаг нээх"}
                  </ReaderButton>
                </motion.div>
                <motion.p {...rise(at(0.4))} className="mt-6 text-[15px] text-letter-muted">
                  Илгээсэн: <span className="font-hand text-xl text-letter-fg">{from}</span>
                </motion.p>
              </>
            )}

            {step === 1 && (
              <>
                <Kicker>Энэ жилийн тухай</Kicker>
                <motion.span
                  className="my-8 inline-grid"
                  initial={{ scale: 0, rotate: -120 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 180, damping: 12, delay: 0.1 }}
                >
                  <MotifIcon
                    motif={theme.motif}
                    className="fx-glow size-12"
                    strokeWidth={1.4}
                    style={{ color: "var(--lt-accent)" }}
                  />
                </motion.span>
                <h2 className="max-w-full font-serif text-[30px] leading-[1.2] font-medium break-words sm:text-[34px]">
                  {(letter.title || "Дурсамж дүүрэн нэгэн жил.").split(/\s+/).map((word, i) => (
                    <motion.span
                      key={i}
                      className="inline-block"
                      initial={{ opacity: 0, y: 18, rotateX: -80, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, rotateX: 0, filter: "blur(0px)" }}
                      transition={{ delay: at(0.25 + i * 0.07), duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {word}&nbsp;
                    </motion.span>
                  ))}
                </h2>
                <motion.div {...rise(at(0.4))}>
                  <ReaderButton onClick={next}>Цааш унших</ReaderButton>
                </motion.div>
              </>
            )}

            {step === 2 && (
              <MessagePage
                to={to}
                from={from}
                text={letter.message || "Таны бичсэн захиа энд харагдана."}
                instant={!full || !!reduce}
                smooth={!reduce}
                buttonDelay={at(0.3)}
                onNext={next}
              />
            )}

            {step === 3 && (
              <>
                <ChristmasTree
                  still={!!reduce}
                  className={cn("h-auto shrink-0", full ? "w-[150px] sm:w-[170px] [@media(max-height:720px)]:w-[110px]" : "w-[118px]")}
                />
                <div
                  className={cn(
                    "mt-3 mb-4 flex font-display leading-none font-semibold tracking-tight perspective-[600px]",
                    full ? "text-[72px] sm:text-[84px] [@media(max-height:720px)]:mt-1 [@media(max-height:720px)]:mb-2 [@media(max-height:720px)]:text-[52px]" : "text-[60px]",
                  )}
                  style={{ color: "var(--lt-accent)", textShadow: extrude }}
                  aria-label={String(NEXT_YEAR)}
                >
                  {String(NEXT_YEAR)
                    .split("")
                    .map((d, i) => (
                      <motion.span
                        key={i}
                        aria-hidden="true"
                        className="inline-block"
                        initial={{ opacity: 0, rotateX: 100, y: 30 }}
                        animate={{ opacity: 1, rotateX: 0, y: 0 }}
                        style={{ transformOrigin: "50% 100%" }}
                        transition={{ type: "spring", stiffness: 150, damping: 13, delay: at(1.9 + i * 0.12) }}
                      >
                        {d}
                      </motion.span>
                    ))}
                </div>
                <motion.h2 {...rise(at(2.4))} className={cn("font-serif leading-tight font-medium", full ? "text-[26px] sm:text-[30px]" : "text-[26px]")}>
                  Шинэ оны мэнд хүргэе!
                </motion.h2>
                <motion.div {...rise(at(2.55))} className="mt-3 w-full max-w-[34ch]">
                  {full ? (
                    <ScratchReveal
                      className="rounded-xl"
                      onReveal={() => burst([...theme.swatch.slice(1), "#ffffff", "#ffe8a3"])}
                    >
                      <Wish text={letter.wish} />
                    </ScratchReveal>
                  ) : (
                    <Wish text={letter.wish} />
                  )}
                </motion.div>
                <motion.div {...rise(at(2.7))} className="flex flex-col items-center">
                  <ReaderButton onClick={() => go(0)}>
                    <RotateCcw className="size-4" aria-hidden="true" /> Дахин унших
                  </ReaderButton>
                  {onCreate && (
                    <button
                      type="button"
                      onClick={onCreate}
                      className="mt-5 inline-flex items-center gap-1.5 rounded-sm text-[15px] underline decoration-current/40 underline-offset-4 hover:decoration-current focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none"
                    >
                      <PenLine className="size-4" aria-hidden="true" /> Өөрөө захиа бичих
                    </button>
                  )}
                </motion.div>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </motion.div>

      {/* bottom nav */}
      <div className="flex shrink-0 items-center justify-between px-4 pt-1 pb-4 text-sm tabular-nums sm:px-5 sm:pb-5">
        <NavButton onClick={prev} disabled={step === 0} label="Өмнөх хэсэг">
          <ArrowLeft className="size-4" aria-hidden="true" />
        </NavButton>
        <span className="text-letter-muted">
          {step + 1} / {STEPS}
        </span>
        <NavButton onClick={next} disabled={step === STEPS - 1} label="Дараах хэсэг">
          <ArrowRight className="size-4" aria-hidden="true" />
        </NavButton>
      </div>
    </div>
  );
}

function Wish({ text }: { text: string }) {
  return (
    <p className="px-3 py-2 font-serif text-lg leading-relaxed break-words text-letter-muted italic">
      “{text || "Сайхан бүхэн чамайг олох болтугай."}”
    </p>
  );
}

/**
 * Types the letter out, finishing in about three seconds however long it is.
 * `finish` shows it all at once.
 */
function useTypewriter(text: string, instant: boolean) {
  const [shown, setShown] = useState(instant ? Infinity : 0);
  const done = shown >= text.length;

  useEffect(() => {
    if (done) return;
    const per = Math.max(1, Math.ceil(text.length / 110));
    const id = window.setTimeout(() => setShown((n) => n + per), shown === 0 ? 700 : 26);
    return () => window.clearTimeout(id);
  }, [shown, done, text.length]);

  return { visible: done ? text : text.slice(0, shown), done, finish: () => setShown(Infinity) };
}

/**
 * The letter on paper. A long message scrolls inside the paper, which shrinks
 * to fit the screen; a fade and a "scroll down" cue show there is more, and the
 * main button keeps reading (scrolls a screenful) until the end is reached, so
 * nobody skips to the next page without knowing the letter went on.
 */
function MessagePage({
  to,
  from,
  text,
  instant,
  smooth,
  buttonDelay,
  onNext,
}: {
  to: string;
  from: string;
  text: string;
  instant: boolean;
  smooth: boolean;
  buttonDelay: number;
  onNext: () => void;
}) {
  const { visible, done, finish } = useTypewriter(text, instant);
  const box = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  const measure = useCallback(() => {
    const el = box.current;
    if (el) setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 8);
  }, []);

  // Re-check when the box resizes (screen, rotation) or the text grows (typing).
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  const advance = () => {
    if (!done) finish();
    const el = box.current;
    if (!atEnd && el) el.scrollBy({ top: el.clientHeight * 0.8, behavior: smooth ? "smooth" : "auto" });
    else if (done) onNext();
  };

  return (
    <>
      <motion.article
        initial={{ opacity: 0, rotateX: -75, y: -10 }}
        animate={{ opacity: 1, rotateX: 0, y: 0, rotate: -0.5 }}
        style={{ transformOrigin: "50% 0%" }}
        transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.1 }}
        className="letter-paper relative flex min-h-0 w-full max-w-md flex-col rounded-md px-5 pt-5 pb-5 text-left shadow-[0_24px_48px_-20px_rgb(0_0_0/0.55)] select-text sm:px-6 sm:pt-6 sm:pb-7"
      >
        <span className="shrink-0 text-[13px] opacity-60">{YEAR} оны 12-р сар</span>
        <h3 className="mt-2 shrink-0 font-serif text-[22px] font-semibold break-words sm:mt-3">{to},</h3>
        <div className="relative mt-2 flex min-h-0 flex-col sm:mt-3">
          <div
            ref={box}
            onScroll={(e) => {
              measure();
              if (e.currentTarget.scrollTop > 4) setScrolled(true);
            }}
            tabIndex={atEnd ? undefined : 0}
            role="region"
            aria-label="Захианы бичвэр"
            className={cn(
              "min-h-0 overflow-y-auto overscroll-contain rounded-sm pr-1 font-serif text-[17px] leading-[1.9em] break-words whitespace-pre-line focus-visible:ring-2 focus-visible:ring-current/40 focus-visible:outline-none",
              !atEnd && "[mask-image:linear-gradient(to_bottom,black_calc(100%-4.5rem),transparent)]",
            )}
          >
            <div>
              <span className="sr-only">{text}</span>
              <span aria-hidden="true" onClick={finish} className={cn(!done && "cursor-pointer")}>
                {visible}
                {!done && (
                  <span
                    className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.18em] animate-pulse"
                    style={{ background: "var(--lt-accent)" }}
                  />
                )}
              </span>
            </div>
          </div>
          <AnimatePresence>
            {!atEnd && !scrolled && (
              <motion.button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={advance}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-1 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full px-3 py-1 text-[13px] font-medium whitespace-nowrap shadow-sm"
                style={{ background: "var(--lt-ink)", color: "var(--lt-paper)" }}
              >
                Доош гүйлгэж уншаарай
                <ChevronDown className={cn("size-3.5", smooth && "animate-bounce")} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        <div className="mt-4 shrink-0 text-right sm:mt-5">
          <span className="text-sm opacity-70">Сэтгэлээсээ,</span>
          <br />
          <span className="font-hand text-[28px] leading-none break-words" style={{ color: "var(--lt-accent)" }}>
            {from}
          </span>
        </div>
      </motion.article>
      <motion.div {...rise(buttonDelay)} className="shrink-0">
        <ReaderButton onClick={advance}>
          {atEnd ? (
            "Бас нэг зүйл"
          ) : (
            <>
              Үргэлжлүүлэн унших <ArrowDown className="size-4" aria-hidden="true" />
            </>
          )}
        </ReaderButton>
      </motion.div>
    </>
  );
}

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <motion.p {...rise(0)} className="text-[15px] font-medium" style={{ color: "var(--lt-accent)" }}>
      {children}
    </motion.p>
  );
}

function ReaderButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        chunky,
        "mt-5 inline-flex h-12 shrink-0 items-center gap-2 px-6 sm:mt-7 text-[15px] font-semibold [--chunk:color-mix(in_oklab,var(--lt-accent)_55%,black)] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:outline-none disabled:opacity-70",
      )}
      style={{ background: "var(--lt-accent)", color: "var(--lt-accent-fg)" }}
    >
      {children}
    </button>
  );
}

function NavButton({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-11 place-items-center rounded-full bg-current/10 transition-colors hover:bg-current/20 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none disabled:opacity-30"
    >
      <span className="text-letter-fg">{children}</span>
    </button>
  );
}
