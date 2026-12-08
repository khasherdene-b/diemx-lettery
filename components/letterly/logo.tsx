import { Gift, Snowflake, Sparkles, Star, Wine, type LucideProps } from "lucide-react";
import type { ThemeMotif } from "@/lib/themes";
import { cn } from "@/lib/utils";

/** Wordmark. The hyphen is the only accent: a mandarin dash. */
export function Logo({ className }: { className?: string }) {
  return (
    <span translate="no" className={cn("font-display text-[17px] font-semibold tracking-tight", className)}>
      diemx<span className="text-primary">-</span>lettery
    </span>
  );
}

/** Lucide's pine reads as a bell at 16px, so the tree is drawn here. */
function Fir({ size = 24, strokeWidth = 2, color = "currentColor", ...props }: LucideProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 2 7 9h3l-4 6h3l-4 5h14l-4-5h3l-4-6h3z" />
      <path d="M12 20v2" />
    </svg>
  );
}

const motifIcons = {
  star: Star,
  snowflake: Snowflake,
  tree: Fir,
  glass: Wine,
  gift: Gift,
  sparkles: Sparkles,
} satisfies Record<ThemeMotif, React.ComponentType<LucideProps>>;

export function MotifIcon({ motif, ...props }: { motif: ThemeMotif } & LucideProps) {
  const Icon = motifIcons[motif];
  return <Icon aria-hidden="true" {...props} />;
}
