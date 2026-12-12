"use client";

import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { chunky } from "@/components/letterly/styles";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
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
  const [includeNote, setIncludeNote] = useState(false);
  const note = isProtected
    ? "Чамд шинэ оны захиа бичлээ. Нууц үгийг нь тусад нь хэлнэ ээ."
    : "Чамд шинэ оны захиа бичлээ. Завтайдаа нээгээд уншаарай.";
  const message = includeNote ? note + "\n\n" + url : url;
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    setIncludeNote(false);
    const id = window.setTimeout(() => burst([...getTheme(themeId).swatch.slice(1), "#f28a1e", "#ffffff"]), 150);
    return () => window.clearTimeout(id);
  }, [open, themeId]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast.success(includeNote ? "Зурвас, холбоосыг хууллаа" : "Холбоосыг хууллаа", {
        description: isProtected ? "Нууц үгээ тусад нь илгээхээ мартуузай." : undefined,
      });
    } catch {
      const input = document.getElementById("share-link") as HTMLTextAreaElement | null;
      input?.focus();
      input?.select();
      toast("Автоматаар хуулж чадсангүй", { description: "Сонгосон хэсгийг хуулж аваарай." });
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: "Чамд шинэ оны захиа ирлээ", text: includeNote ? note : undefined, url });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error("Хуваалцаж чадсангүй. Холбоосоо хуулж илгээгээрэй.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto rounded-2xl border-border bg-card p-0 overscroll-contain sm:max-w-[460px]">
        <div className="px-6 pt-7 pb-6 sm:px-7">
          <SentMark />
          <DialogTitle className="mt-5 font-display text-[22px] leading-snug font-semibold">Холбоос бэлэн боллоо</DialogTitle>
          <DialogDescription className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            {recipient.trim() ? (
              <>
                Хүлээн авагч: <span className="font-medium break-words text-foreground">{recipient}</span>.{" "}
              </>
            ) : null}
            {isProtected
              ? "Холбоосыг илгээгээд нууц үгээ тусад нь, жишээлбэл утсаар хэлээрэй."
              : "Энэ холбоосыг авсан хүн бүр захиаг унших боломжтой."}
          </DialogDescription>

          <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl bg-secondary/70 p-3 text-[15px]">
            <input type="checkbox" checked={includeNote} className="size-5 accent-night"
              onChange={(event) => { setIncludeNote(event.target.checked); setCopied(false); }} />
            Мэндчилгээ хамт илгээх
          </label>
          <label htmlFor="share-link" className="mt-4 mb-2 block text-[15px] font-medium">
            {includeNote ? "Мэндчилгээ ба холбоос" : "Холбоос"}
          </label>
          <div className="flex flex-col gap-3">
            <Textarea
              id="share-link"
              value={message}
              readOnly
              onFocus={(e) => e.target.select()}
              className={cn("min-h-0 resize-none rounded-xl border-input bg-secondary/60 text-sm [overflow-wrap:anywhere] md:text-sm", includeNote ? "h-32" : "h-16")}
            />
            <Button onClick={copy} className={cn(chunky, "h-12 shrink-0 px-5 text-[15px] font-semibold hover:bg-[#ff9d3a]")}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? "Хуулсан" : "Хуулах"}
            </Button>
          </div>
          {!short && (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Богино холбоос үүссэнгүй. Урт холбоосыг зарим апп тасалж болзошгүй тул илгээснийхээ дараа бүтнээрээ очсон эсэхийг шалгаарай.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border bg-secondary/50 px-6 py-4 sm:px-7">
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
