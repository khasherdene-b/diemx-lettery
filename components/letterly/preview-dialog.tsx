"use client";

import { LetterReader } from "@/components/letterly/letter-reader";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Letter } from "@/lib/letter";

/** Full-screen preview of a letter, as the recipient will see it. */
export function PreviewDialog({ letter, onClose }: { letter: Letter | null; onClose: () => void }) {
  return (
    <Dialog open={!!letter} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[96dvh] overflow-y-auto overscroll-contain border-0 bg-transparent p-0 shadow-none sm:max-w-md"
      >
        <DialogTitle className="sr-only">Урьдчилсан харагдац</DialogTitle>
        {letter && <LetterReader letter={letter} variant="full" keyboard onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
