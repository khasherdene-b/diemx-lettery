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
import { ArrowLeft, ArrowRight, ChevronDown, PenLine, RotateCcw, X } from "lucide-react";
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
const stepNames = ["Дугтуй", "Гарчиг", "Захиа", "Ерөөл"];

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
  const [plain, setPlain] = useState(false);
  const [large, setLarge] = useState(false);
  const [opening, setOpening] = useState(false);
  const openTimer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  const theme = getTheme(letter.theme);
  const full = variant === "full";
  const reduce = useReducedMotion();
  /** Choreography delays collapse to zero for people who prefer less motion. */
  const at = (t: number) => (reduce ? 0 : full ? t : t * 0.4); // the editor preview is snappier

  // Gentle 3D tilt that follows the pointer.
  const tiltX = useSpring(useMotionValue(0), { stiffness: 120, damping: 14 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 120, damping: 14 });
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (plain || reduce || e.pointerType !== "mouse") return;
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
    if (plain || reduce || step !== STEPS - 1 || quiet.current) return;
    // Wait for the tree to finish building before the sky lights up.
    let stop: (() => void) | undefined;
    const id = window.setTimeout(() => {
      stop = fireworks([...theme.swatch.slice(1), "#ffffff", "#ffe8a3"]);
    }, 1800);
    return () => {
      window.clearTimeout(id);
      stop?.();
    };
  }, [step, theme, plain, reduce]);

  useEffect(() => {
    if (!keyboard || plain) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      quiet.current = false;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, next, prev, plain]);

  // A swipe turns the page only when it is clearly sideways: a long drag, or a
  // fast flick that also travelled. A vertical scroll that drifts never does.
  const onDragEnd = (_: unknown, info: PanInfo) => {
    const { x, y } = info.offset;
    if (Math.abs(x) < Math.abs(y) * 2) return;
    const fling = Math.abs(x) > 40 && Math.abs(info.velocity.x) > 500;
    if (x < -90 || (fling && x < 0)) next();
    else if (x > 90 || (fling && x > 0)) prev();
  };

  // A new page starts at its top, even if the last one was scrolled far down.
  const toTop = () => {
    const el = root.current;
    if (full && el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  };

  const to = letter.to.trim() || "Найз минь";
  const from = letter.from.trim() || "Чамайг санадаг нэгэн";

  return (
    <div
      ref={root}
      data-letter-theme={letter.theme}
      className={cn(
        "letter-bg-live relative isolate flex flex-col overflow-clip",
        full ? "min-h-[min(780px,92svh)] scroll-mt-2 rounded-2xl" : "h-[640px] rounded-[22px]",
        className,
      )}
      onPointerDownCapture={() => (quiet.current = false)}
      onKeyDownCapture={() => (quiet.current = false)}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTilt}
    >
      {!plain && <ThemeScene theme={letter.theme} />}

      {/* top bar */}
      <div className="flex h-9 shrink-0 items-center justify-between px-4 pt-4 text-[13px] text-letter-muted sm:px-5 sm:pt-5">
        <span>{YEAR} оны захиа</span>
        {full && (
          <button
            type="button"
            className="rounded-full border border-current/40 px-3 py-2 font-medium text-letter-fg hover:bg-current/10"
            onClick={() => {
              resetTilt();
              go(step);
              setPlain(!plain);
            }}
          >
            {plain ? "Хуудас эргүүлж унших" : "Нэг дор унших"}
          </button>
        )}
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

      {plain ? (
        <article className="mx-4 my-6 rounded-2xl bg-[#fffaf0] px-5 py-6 text-[#312617] shadow-xl [overflow-wrap:anywhere] sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-4 text-sm">
            <p>{YEAR} оны арван хоёрдугаар сар</p>
            <button
              type="button"
              aria-pressed={large}
              onClick={() => setLarge(!large)}
              className="rounded-full border border-black/25 px-3 py-2 font-medium hover:bg-black/5"
            >
              {large ? "Хэвийн хэмжээ" : "Үсэг томруулах"}
            </button>
          </div>
          <div className={cn("space-y-5 pt-5 font-serif leading-[1.85] whitespace-pre-wrap", large ? "text-[22px]" : "text-lg")}>
            <p className="italic">{to}</p>
            {letter.title.trim() && <h2 className="text-[1.35em] leading-snug font-semibold">{letter.title}</h2>}
            <p>{letter.message || "Таны бичсэн захиа энд харагдана."}</p>
            {letter.wish.trim() && <p className="border-l-2 border-[#ae7033] pl-4 italic">{letter.wish}</p>}
            <p className="text-right">Сэтгэлээсээ,<br />{from}</p>
          </div>
          <button type="button" className="mt-6 w-full rounded-full border border-black/20 py-3 text-sm font-medium"
            onClick={() => root.current?.scrollIntoView({ block: "start" })}>
            Эхэнд очих
          </button>
        </article>
      ) : (
      <>
      {/* progress */}
      <div className="mt-3 flex shrink-0 gap-1.5 px-4 sm:mt-4 sm:px-5" role="group" aria-label="Захианы хэсгүүд">
        {stepNames.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-current={i === step ? "step" : undefined}
            aria-label={`${i + 1}-р хэсэг: ${name}`}
            onClick={() => go(i)}
            className="relative flex h-7 flex-1 items-center rounded-full before:h-1 before:w-full before:rounded-full before:bg-current/20 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none"
          >
            <motion.span
              className="absolute left-0 h-1 rounded-full"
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
        className={cn(
          "relative flex flex-1 flex-col perspective-[1100px]",
          full ? "overflow-x-clip" : "min-h-0 overflow-hidden",
        )}
        style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: "preserve-3d" }}
      >
        <AnimatePresence mode="wait" custom={dir} initial={false} onExitComplete={toTop}>
          <motion.section
            key={step}
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: dir > 0 ? "0% 50%" : "100% 50%", backfaceVisibility: "hidden" }}
            // The letter page is for reading and scrolling: no swiping there at all.
            drag={step === 2 ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            dragDirectionLock
            onDragEnd={onDragEnd}
            className={cn(
              "flex flex-1 touch-pan-y flex-col items-center justify-center-safe px-4 py-4 text-center select-none sm:px-6 sm:py-6",
              full ? "sm:px-10" : "min-h-0 overflow-y-auto overscroll-contain",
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
                  aria-label="Шинэ оны захиа: дугтуйг нээх"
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
                  Лацан дээр удаан дарж нээгээрэй
                </motion.p>
                <motion.h2 {...rise(at(0.1))} className="max-w-full font-serif text-[34px] leading-[1.15] font-medium [overflow-wrap:anywhere] sm:text-[38px]">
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
                <motion.p {...rise(at(0.4))} className="mt-6 max-w-full text-[15px] [overflow-wrap:anywhere] text-letter-muted">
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
                <h2 className="max-w-full font-serif text-[30px] leading-[1.2] font-medium [overflow-wrap:anywhere] sm:text-[34px]">
                  {(letter.title || "Дурсамж дүүрэн нэгэн жил.").split(/\s+/).map((word, i) => (
                    <motion.span
                      key={i}
                      className="inline-block max-w-full [overflow-wrap:anywhere]"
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
                contained={!full}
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
        <span aria-live="polite" className="text-letter-muted">
          {stepNames[step]} · {step + 1} / {STEPS}
        </span>
        <NavButton onClick={next} disabled={step === STEPS - 1} label="Дараагийн хэсэг">
          <ArrowRight className="size-4" aria-hidden="true" />
        </NavButton>
      </div>
      </>
      )}
    </div>
  );
}

function Wish({ text }: { text: string }) {
  return (
    <p className="px-3 py-2 font-serif text-lg leading-relaxed [overflow-wrap:anywhere] text-letter-muted italic">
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

/** The element that scrolls `el`: a dialog, or the page itself. */
function scrollParent(el: HTMLElement | null): HTMLElement {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
  }
  return (document.scrollingElement ?? document.documentElement) as HTMLElement;
}

/**
 * The letter on paper.
 *
 * Full (recipient): the paper grows with the text and the page itself scrolls,
 * which is the one kind of scrolling every phone and in-app browser gets right.
 * The way on ("Бас нэг зүйл") sits under the signature, so it is only reached
 * after the letter, and only appears once the text has finished typing. While
 * the top of a letter is on screen but its end is not, a cue says to scroll.
 *
 * Contained (editor preview, fixed height): the text scrolls inside the paper.
 */
function MessagePage({
  to,
  from,
  text,
  instant,
  contained,
  smooth,
  buttonDelay,
  onNext,
}: {
  to: string;
  from: string;
  text: string;
  instant: boolean;
  contained: boolean;
  smooth: boolean;
  buttonDelay: number;
  onNext: () => void;
}) {
  const { visible, done, finish } = useTypewriter(text, instant);
  const startRef = useRef<HTMLSpanElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [startVisible, setStartVisible] = useState(true);
  const [endBelow, setEndBelow] = useState(false);

  useEffect(() => {
    const start = startRef.current;
    const end = endRef.current;
    if (contained || !start || !end) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === start) setStartVisible(entry.isIntersecting);
        else setEndBelow(!entry.isIntersecting && entry.boundingClientRect.top > 0);
      }
    });
    observer.observe(start);
    observer.observe(end);
    return () => observer.disconnect();
  }, [contained]);

  const showCue = !contained && startVisible && endBelow;
  // Tilting or folding a tall sheet swings its far end sideways (0.5° over
  // 2000px is ~20px) and clips the text, so only short letters get the flourish.
  const flourish = contained || text.length < 500;
  const scrollOn = () => {
    finish();
    const scroller = scrollParent(endRef.current);
    const height = scroller === document.scrollingElement ? window.innerHeight : scroller.clientHeight;
    scroller.scrollBy({ top: height * 0.7, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <>
      <motion.article
        initial={flourish ? { opacity: 0, rotateX: -75, y: -10 } : { opacity: 0, y: 16 }}
        animate={flourish ? { opacity: 1, rotateX: 0, y: 0, rotate: -0.5 } : { opacity: 1, y: 0 }}
        style={{ transformOrigin: "50% 0%" }}
        transition={flourish ? { type: "spring", stiffness: 90, damping: 14, delay: 0.1 } : { duration: 0.45, delay: 0.1 }}
        className="letter-paper relative w-full max-w-md rounded-md px-5 pt-5 pb-6 text-left shadow-[0_24px_48px_-20px_rgb(0_0_0/0.55)] select-text sm:px-7 sm:pt-7 sm:pb-8"
      >
        <span ref={startRef} className="block text-[13px] opacity-60">
          {YEAR} оны 12-р сар
        </span>
        <h3 className="mt-2 font-serif text-[22px] font-semibold [overflow-wrap:anywhere] sm:mt-3">{to},</h3>
        <div
          className={cn(
            "mt-2 font-serif text-[17px] leading-[1.9em] [overflow-wrap:anywhere] whitespace-pre-line sm:mt-3 sm:text-[18px]",
            contained && "max-h-[260px] overflow-y-auto overscroll-contain pr-1",
          )}
        >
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
        <div className="mt-5 text-right">
          <span className="text-sm opacity-70">Сэтгэлээсээ,</span>
          <br />
          <span className="font-hand text-[28px] leading-none [overflow-wrap:anywhere]" style={{ color: "var(--lt-accent)" }}>
            {from}
          </span>
        </div>
        <div ref={endRef} aria-hidden="true" className="h-px" />

        {/* Sticks to the bottom of the screen while it is needed. */}
        {!contained && (
          <div className="pointer-events-none sticky bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-10 -mb-2 flex h-0 items-end justify-center">
            <AnimatePresence>
              {showCue && (
                <motion.button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={scrollOn}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ delay: 0.4 }}
                  className="pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium whitespace-nowrap shadow-[0_8px_24px_-6px_rgb(0_0_0/0.45)]"
                  style={{ background: "var(--lt-ink)", color: "var(--lt-paper)" }}
                >
                  Доош гүйлгэж уншаарай
                  <ChevronDown className={cn("size-4", smooth && "animate-bounce")} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.article>

      {/* Appears only once the whole letter is out, so it never jumps under a finger. */}
      <div className="flex h-[76px] shrink-0 items-end sm:h-[84px]">
        <AnimatePresence>
          {(done || contained) && (
            <motion.div {...rise(contained ? buttonDelay : 0.15)}>
              <ReaderButton onClick={onNext}>Бас нэг зүйл</ReaderButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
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
