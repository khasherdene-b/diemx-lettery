"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

interface EnvelopeProps {
  open?: boolean;
  className?: string;
  /** Short text on the letter peeking out when opened. */
  note?: string;
  /** 0..1 while the reader holds the seal; draws a ring and makes the wax tremble. */
  seal?: MotionValue<number>;
}

const ease = [0.65, 0, 0.35, 1] as const;

/**
 * Envelope drawn with layered divs so the flap can rotate in 3D.
 * Colors come from the surrounding [data-letter-theme] (--lt-* variables).
 */
export function Envelope({ open = false, className, note = "Шинэ оны захиа", seal }: EnvelopeProps) {
  return (
    <div className={cn("relative aspect-[3/2] w-64 perspective-[1200px]", className)} aria-hidden="true">
      <div className="absolute inset-x-[10%] -bottom-[9%] h-[14%] rounded-[50%] bg-black/40 blur-xl" />

      {/* back */}
      <div
        className="absolute inset-0 rounded-xl"
        style={{ background: "color-mix(in oklab, var(--lt-accent) 38%, var(--lt-from))" }}
      />

      {/* letter */}
      <motion.div
        className="letter-paper absolute inset-x-[7%] top-[5%] bottom-[7%] z-[2] flex flex-col items-center rounded-md px-[8%] pt-[7%] shadow-md [container-type:inline-size]"
        initial={false}
        animate={{ y: open ? "-52%" : "0%" }}
        transition={{ delay: open ? 0.45 : 0, type: "spring", stiffness: 110, damping: 15 }}
      >
        <span className="text-[5.4cqw] font-medium whitespace-nowrap opacity-70">
          {note}
        </span>
        <span className="mt-[6%] h-[3px] w-3/4 rounded bg-current opacity-15" />
        <span className="mt-[4%] h-[3px] w-5/6 rounded bg-current opacity-15" />
        <span className="mt-[4%] h-[3px] w-2/3 rounded bg-current opacity-15" />
        <Heart className="mt-[7%] size-4 fill-current" style={{ color: "var(--lt-accent)" }} />
      </motion.div>

      {/* front pocket */}
      <div
        className="absolute inset-0 z-[3] rounded-xl"
        style={{
          clipPath: "polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%)",
          background:
            "linear-gradient(165deg, color-mix(in oklab, var(--lt-paper) 84%, var(--lt-accent)), color-mix(in oklab, var(--lt-paper) 64%, var(--lt-accent)))",
        }}
      />
      <svg className="absolute inset-0 z-[3] h-full w-full" viewBox="0 0 300 200" preserveAspectRatio="none">
        <path d="M2 198 150 104 298 198" fill="none" stroke="var(--lt-ink)" strokeOpacity=".12" strokeWidth="1.5" />
      </svg>

      {/* flap */}
      <motion.div
        className="absolute inset-x-0 top-0 h-[56%] origin-top rounded-t-xl"
        style={{
          clipPath: "polygon(0 0, 100% 0, 50% 100%)",
          background:
            "linear-gradient(180deg, color-mix(in oklab, var(--lt-paper) 74%, var(--lt-accent)), color-mix(in oklab, var(--lt-paper) 58%, var(--lt-accent)))",
          filter: "drop-shadow(0 4px 6px rgb(0 0 0 / 0.15))",
        }}
        initial={false}
        animate={{ rotateX: open ? 180 : 0, zIndex: open ? 1 : 4 }}
        transition={{ rotateX: { duration: 0.6, ease }, zIndex: { delay: 0.3, duration: 0 } }}
      />

      {/* wax seal */}
      <motion.div
        className="absolute top-[56%] left-1/2 z-[5] -mt-[7%] -ml-[7%] grid aspect-square w-[14%] place-items-center rounded-full shadow-lg ring-4 ring-black/5"
        style={{
          background: "radial-gradient(circle at 35% 30%, color-mix(in oklab, var(--lt-accent) 70%, white), var(--lt-accent))",
          color: "var(--lt-accent-fg)",
        }}
        initial={false}
        animate={{ scale: open ? 0 : 1, opacity: open ? 0 : 1, rotate: open ? 40 : 0 }}
        transition={{ duration: 0.3 }}
      >
        {seal ? <TremblingHeart seal={seal} /> : <Heart className="size-[45%] fill-current" strokeWidth={0} />}
      </motion.div>
      {seal && !open && <SealRing seal={seal} />}
    </div>
  );
}

function TremblingHeart({ seal }: { seal: MotionValue<number> }) {
  const rotate = useTransform(seal, (v) => Math.sin(v * 70) * v * 14);
  const scale = useTransform(seal, [0, 1], [1, 1.25]);
  return (
    <motion.span className="grid size-full place-items-center" style={{ rotate, scale }}>
      <Heart className="size-[45%] fill-current" strokeWidth={0} />
    </motion.span>
  );
}

/** Progress ring around the wax seal while it is being held. */
function SealRing({ seal }: { seal: MotionValue<number> }) {
  const opacity = useTransform(seal, [0, 0.03], [0, 1]);
  return (
    <motion.svg
      viewBox="0 0 40 40"
      className="pointer-events-none absolute top-[56%] left-1/2 z-[6] aspect-square w-[25%] -translate-x-1/2 -translate-y-1/2 -rotate-90"
      style={{ opacity }}
    >
      <circle cx="20" cy="20" r="17" fill="none" stroke="var(--lt-accent)" strokeOpacity=".25" strokeWidth="3" />
      <motion.circle
        cx="20"
        cy="20"
        r="17"
        fill="none"
        stroke="var(--lt-accent)"
        strokeWidth="3"
        strokeLinecap="round"
        style={{ pathLength: seal }}
      />
    </motion.svg>
  );
}
