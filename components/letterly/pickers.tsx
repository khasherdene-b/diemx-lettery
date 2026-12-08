"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { MotifIcon } from "@/components/letterly/logo";
import type { Template } from "@/lib/letter";
import { themes, type ThemeId } from "@/lib/themes";
import { cn } from "@/lib/utils";

export function ThemePicker({ value, onChange }: { value: ThemeId; onChange: (id: ThemeId) => void }) {
  return (
    <div role="radiogroup" aria-label="Захианы өнгө төрх" className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
      {themes.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(t.id)}
            className="group rounded-xl text-left focus-visible:outline-none"
          >
            <motion.span
              data-letter-theme={t.id}
              animate={selected ? { scale: [1, 0.94, 1.03, 1], rotate: [0, -1.5, 1, 0] } : { scale: 1, rotate: 0 }}
              transition={{ duration: 0.45 }}
              className={cn(
                "letter-bg relative block aspect-[5/3] overflow-hidden rounded-xl ring-offset-2 ring-offset-card transition-shadow",
                selected ? "ring-2 ring-foreground" : "ring-1 ring-black/10 group-hover:ring-black/30",
                "group-focus-visible:ring-2 group-focus-visible:ring-ring",
              )}
            >
              <span className="letter-paper absolute top-1/2 left-1/2 h-[58%] w-[46%] -translate-x-1/2 -translate-y-[46%] -rotate-3 rounded-[3px] shadow-md">
                <span className="absolute top-[22%] left-[14%] h-px w-[60%] bg-current opacity-30" />
                <span className="absolute top-[42%] left-[14%] h-px w-[70%] bg-current opacity-30" />
                <span className="absolute top-[62%] left-[14%] h-px w-[44%] bg-current opacity-30" />
              </span>
              <MotifIcon
                motif={t.motif}
                className="absolute top-2.5 left-2.5 size-4"
                style={{ color: "var(--lt-accent)" }}
              />
              {selected && (
                <motion.span
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-white text-night shadow"
                >
                  <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </motion.span>
              )}
            </motion.span>
            <span className="mt-2 block text-[15px] leading-tight font-medium">{t.name}</span>
            <span className="block text-sm text-muted-foreground">{t.description}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TemplatePicker({
  templates,
  value,
  onChange,
}: {
  templates: Template[];
  value: string | null;
  onChange: (t: Template) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Захианы загвар" className="flex flex-wrap gap-2">
      {templates.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(t)}
            className={cn(
              "relative h-10 rounded-full border px-4 text-[15px] font-medium transition-[color,border-color,transform] active:scale-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none",
              selected ? "border-night text-white" : "border-input bg-card text-foreground hover:border-foreground/40",
            )}
          >
            {selected && (
              <motion.span
                layoutId="template-pill"
                className="absolute inset-0 rounded-full bg-night"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative">{t.name}</span>
          </button>
        );
      })}
    </div>
  );
}
