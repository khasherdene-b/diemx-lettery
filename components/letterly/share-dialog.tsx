"use client";

import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { chunky } from "@/components/letterly/styles";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { burst } from "@/lib/celebrate";
import { getTheme, type ThemeId } from "@/lib/themes";

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
  /** False: the short-link service was down, so this is the long link. */
  short: boolean;
  isProtected: boolean;
  recipient: string;
  themeId: ThemeId;
}

export function ShareDialog({ open, onOpenChange, url, short, isProtected, recipient, themeId }: ShareDialogProps) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const id = window.setTimeout(() => burst([...getTheme(themeId).swatch.slice(1), "#f28a1e", "#ffffff"]), 150);
    return () => window.clearTimeout(id);
  }, [open, themeId]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Холбоос хуулагдлаа", {
        description: isProtected ? "Нууц үгээ тусад нь илгээхээ мартуузай." : undefined,
      });
    } catch {
      const input = document.getElementById("share-link") as HTMLInputElement | null;
      input?.focus();
      input?.select();
      toast("Холбоосыг сонголоо", { description: "Ctrl+C (Mac дээр ⌘+C) дарж хуулна уу." });
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: "Чамд шинэ оны захиа ирлээ", url });
    } catch {
      /* closed by the user */
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 overscroll-contain sm:max-w-[460px]">
        <div className="px-6 pt-7 pb-6 sm:px-7">
          <SentMark />
          <DialogTitle className="mt-5 font-display text-[22px] leading-snug font-semibold">Захиа бэлэн боллоо</DialogTitle>
          <DialogDescription className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            {recipient.trim() ? (
              <>
                Хүлээн авагч: <span className="font-medium break-words text-foreground">{recipient}</span>.{" "}
              </>
            ) : null}
            {isProtected
              ? "Доорх холбоосыг илгээгээд, нууц үгээ өөр сувгаар (жишээ нь, утсаар) хэлээрэй."
              : "Доорх холбоосыг авсан хэн ч захиаг уншиж чадна."}
          </DialogDescription>

          <label htmlFor="share-link" className="mt-6 mb-2 block text-[15px] font-medium">
            Холбоос
          </label>
          <div className="flex gap-2">
            <Input
              id="share-link"
              value={url}
              readOnly
              onFocus={(e) => e.target.select()}
              className="h-12 min-w-0 rounded-xl border-input bg-secondary/60 text-sm md:text-sm"
            />
            <Button onClick={copy} className={cn(chunky, "h-12 shrink-0 px-5 text-[15px] font-semibold hover:bg-[#ff9d3a]")}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Хуулсан" : "Хуулах"}
            </Button>
          </div>
          {!short && (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Богино холбоос үүсгэж чадсангүй, тиймээс урт холбоос өглөө. Instagram, SMS зэрэг нь урт холбоосыг тасалж болзошгүй тул
              имэйл эсвэл Messenger-ээр илгээх нь найдвартай.
            </p>
          )}
        </div>

        <div className="flex gap-2 border-t border-border bg-secondary/50 px-6 py-4 sm:px-7">
          {canShare && (
            <Button variant="outline" onClick={nativeShare} className="h-11 flex-1 rounded-full border-input bg-card text-[15px]">
              <Share2 aria-hidden="true" /> Хуваалцах
            </Button>
          )}
          <Button variant="outline" asChild className="h-11 flex-1 rounded-full border-input bg-card text-[15px]">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" /> Нээж үзэх
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A mandarin sticker whose tick draws itself when the link is ready. */
function SentMark() {
  return (
    <motion.svg
      viewBox="0 0 56 56"
      className="size-14 -rotate-6"
      initial={{ scale: 0, rotate: -40 }}
      animate={{ scale: 1, rotate: -6 }}
      transition={{ type: "spring", stiffness: 300, damping: 14 }}
      aria-hidden="true"
    >
      <circle cx="28" cy="30" r="24" fill="#b65d06" />
      <circle cx="28" cy="27" r="24" fill="#f28a1e" />
      <motion.path
        d="M17 27.5 25 35 39 20"
        fill="none"
        stroke="#12204a"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, delay: 0.25, ease: "easeOut" }}
      />
    </motion.svg>
  );
}
