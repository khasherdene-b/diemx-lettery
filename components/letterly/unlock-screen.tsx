"use client";

import { Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Envelope } from "@/components/letterly/envelope";
import { chunky } from "@/components/letterly/styles";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/letterly/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { openSealed, type Letter } from "@/lib/letter";

interface UnlockScreenProps {
  token: string;
  onUnlock: (letter: Letter) => void;
  onCreate: () => void;
}

export function UnlockScreen({ token, onUnlock, onCreate }: UnlockScreenProps) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [opened, setOpened] = useState(false);

  async function unlock(e: React.FormEvent) {
    e.preventDefault();
    if (busy || opened) return;
    if (!password) {
      setError("Илгээгчээс авсан нууц үгээ оруулна уу.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const letter = await openSealed(token, password);
      setPassword("");
      setOpened(true);
      window.setTimeout(() => onUnlock(letter), 1100);
    } catch {
      setAttempts((n) => n + 1);
      setError(
        !globalThis.crypto?.subtle
          ? "Энэ холбоосыг https:// хаягаар нээнэ үү."
          : "Нууц үг таарсангүй. Том, жижиг үсгээ шалгаарай. Хуулахдаа илүү зай оруулсан эсэхээ бас нягтлаарай.",
      );
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col bg-night text-white">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-5">
        <Logo />
      </header>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center px-5 pt-6 pb-12 text-center">
        <motion.div
          data-letter-theme="midnight"
          initial={{ y: -30, opacity: 0, rotate: -8 }}
          animate={{ y: 0, opacity: 1, rotate: -2 }}
          transition={{ type: "spring", stiffness: 120, damping: 14 }}
        >
          <Envelope open={opened} className="w-56" />
        </motion.div>

        <h1 className="mt-10 font-display text-[28px] leading-tight font-semibold">Чамд захиа ирлээ</h1>
        <p className="mt-3 text-base leading-relaxed text-night-fg">
          Захиа нууц үгээр хамгаалагдсан. Илгээгчээс авсан нууц үгээ оруулаад нээгээрэй.
        </p>

        <motion.form
          key={attempts}
          onSubmit={unlock}
          noValidate
          animate={attempts ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
          transition={{ duration: 0.35 }}
          className="mt-8 w-full text-left"
        >
          <label htmlFor="unlock-pass" className="mb-2 block text-[15px] font-medium">
            Нууц үг
          </label>
          <div className="relative">
            <Input
              id="unlock-pass"
              name="password"
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              maxLength={256}
              autoComplete="off"
              spellCheck={false}
              disabled={busy || opened}
              aria-invalid={!!error}
              aria-describedby={error ? "unlock-error" : undefined}
              className="h-12 rounded-xl border-white/20 bg-white px-4 pr-12 text-base text-foreground md:text-base focus-visible:ring-white/40"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Нууц үгийг нуух" : "Нууц үгийг харах"}
              className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {show ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
            </button>
          </div>
          <p id="unlock-error" role="alert" aria-live="polite" className="mt-2 min-h-6 text-[15px] text-[#ffc7a6]">
            {error}
          </p>
          <Button type="submit" size="lg" disabled={busy || opened} className={cn(chunky, "mt-2 h-12 w-full text-base font-semibold hover:bg-[#ff9d3a]")}>
            {opened ? (
              "Нээгдлээ"
            ) : busy ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" /> Нээж байна…
              </>
            ) : (
              "Нууц үгээр нээх"
            )}
          </Button>
        </motion.form>

        <p className="mt-6 text-sm text-night-fg">
          <Lock className="mr-1.5 inline size-3.5 -translate-y-px" aria-hidden="true" />
          Нууц үг ирээгүй бол захиа илгээсэн хүнээс асуугаарай.
        </p>

        <button
          type="button"
          onClick={onCreate}
          className="mt-auto pt-10 text-[15px] text-night-fg underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          Өөрөө захиа бичих
        </button>
      </div>
    </main>
  );
}
