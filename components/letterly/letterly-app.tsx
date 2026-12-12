"use client";

import { AnimatePresence, MotionConfig, motion, useAnimate } from "motion/react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Editor, type ShareResult } from "@/components/letterly/editor";
import { Hero, SiteFooter, SiteHeader } from "@/components/letterly/landing";
import { Logo } from "@/components/letterly/logo";
import { Snowfall } from "@/components/letterly/snowfall";
import { chunky } from "@/components/letterly/styles";
import { LetterNotFound, fetchStoredToken } from "@/lib/short-link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Loaded only when needed, so the landing page ships and runs less JavaScript.
const LetterReader = dynamic(() => import("@/components/letterly/letter-reader").then((m) => m.LetterReader), { ssr: false });
const ShareDialog = dynamic(() => import("@/components/letterly/share-dialog").then((m) => m.ShareDialog), { ssr: false });
const UnlockScreen = dynamic(() => import("@/components/letterly/unlock-screen").then((m) => m.UnlockScreen), { ssr: false });
const PreviewDialog = dynamic(() => import("@/components/letterly/preview-dialog").then((m) => m.PreviewDialog), { ssr: false });

const LINK_HASH = /^#(letter|sealed)=/;

/** True on wide screens only; false during SSR and hydration. */
function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(min-width: 1024px)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}
import {
  decodeLetter,
  initialLetter,
  normalizeLetter,
  openWithKey,
  parseSealed,
  templates,
  type Letter,
  type Template,
  type TextField,
} from "@/lib/letter";

type Route =
  | { kind: "loading" }
  | { kind: "compose" }
  | { kind: "letter"; letter: Letter }
  | { kind: "sealed"; token: string }
  | { kind: "invalid"; reason?: "gone" | "offline" };

const DRAFT_KEY = "letterly-draft-v2";
const LEGACY_DRAFT_KEY = "letterly-draft-v1";

type Follow = { step: number; at: number } | null;

/** Which reader page shows each field, so the preview follows the cursor. */
const fieldStep: Record<TextField, number> = { to: 0, from: 0, title: 1, message: 2, wish: 3 };

const demoLetter: Letter = {
  to: "Найз минь",
  from: "diemx-lettery",
  theme: "pine",
  title: templates[1].title,
  message: templates[1].message,
  wish: templates[1].wish,
};

function routeFromHash(hash: string): Route {
  if (hash.startsWith("#sealed=")) {
    try {
      const token = hash.slice(8);
      parseSealed(token);
      return { kind: "sealed", token };
    } catch {
      return { kind: "invalid" };
    }
  }
  if (hash.startsWith("#letter=")) {
    try {
      return { kind: "letter", letter: decodeLetter(hash.slice(8)) };
    } catch {
      return { kind: "invalid" };
    }
  }
  return { kind: "compose" };
}

const sameText = (a: Letter, b: Letter) =>
  a.to === b.to && a.from === b.from && a.title === b.title && a.message === b.message && a.wish === b.wish;

/** Short link: fetch the stored (still encrypted) letter, then open it like a long link. */
async function routeFromShortLink(id: string): Promise<Route> {
  let token: string;
  try {
    token = await fetchStoredToken(id);
  } catch (e) {
    return { kind: "invalid", reason: e instanceof LetterNotFound ? "gone" : "offline" };
  }
  try {
    if (token.startsWith("2.")) {
      parseSealed(token);
      return { kind: "sealed", token };
    }
    return { kind: "letter", letter: await openWithKey(token, window.location.hash.slice(1)) };
  } catch {
    return { kind: "invalid" };
  }
}

export function LetterlyApp({ shortId }: { shortId?: string } = {}) {
  // The landing page renders on the server; links resolve on the client (see the head script in layout).
  const [route, setRoute] = useState<Route>(shortId ? { kind: "loading" } : { kind: "compose" });
  const [letter, setLetter] = useState<Letter>(initialLetter);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(templates[0].id);
  const [saveDraft, setSaveDraft] = useState(false);
  const [storageOK, setStorageOK] = useState(true);
  const [follow, setFollow] = useState<Follow>(null);
  const [preview, setPreview] = useState<Letter | null>(null);
  const [share, setShare] = useState<ShareResult | null>(null);
  const [shareMounted, setShareMounted] = useState(false);
  const [previewMounted, setPreviewMounted] = useState(false);
  const wide = useWide();

  // A long link's landing page was hidden before paint; show the page once its route is known.
  useLayoutEffect(() => {
    if (route.kind !== "compose" || !LINK_HASH.test(window.location.hash))
      document.documentElement.classList.remove("is-link");
  }, [route.kind]);
  useEffect(() => {
    if (share) setShareMounted(true);
  }, [share]);
  useEffect(() => {
    if (preview) setPreviewMounted(true);
  }, [preview]);
  const [savedPoint, setSavedPoint] = useState<Letter>(initialLetter);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY) ?? localStorage.getItem(LEGACY_DRAFT_KEY);
      if (saved) {
        const draft = normalizeLetter(JSON.parse(saved));
        setLetter(draft);
        setSavedPoint(draft);
        setSelectedTemplate(null);
        setSaveDraft(true);
      }
    } catch {
      setStorageOK(false);
    }
    setLoaded(true);
    if (shortId) {
      let live = true;
      routeFromShortLink(shortId).then((next) => live && setRoute(next));
      return () => {
        live = false;
      };
    }
    const sync = () => {
      const next = routeFromHash(window.location.hash);
      if (next.kind !== "compose") {
        setShare(null);
        setPreview(null);
        toast.dismiss("template-change");
      }
      setRoute(next);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [shortId]);

  // Persist (or clear) the draft only while composing.
  useEffect(() => {
    if (!loaded || route.kind !== "compose") return;
    try {
      if (saveDraft) localStorage.setItem(DRAFT_KEY, JSON.stringify(letter));
      else localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem(LEGACY_DRAFT_KEY);
    } catch {
      setStorageOK(false);
    }
  }, [loaded, letter, saveDraft, route.kind]);

  // Warn before leaving with writing that is neither saved nor sent.
  const unsaved = route.kind === "compose" && (!saveDraft || !storageOK) && !sameText(letter, savedPoint);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const update = useCallback((patch: Partial<Letter>) => {
    setLetter((old) => ({ ...old, ...patch }));
    if ("title" in patch || "message" in patch || "wish" in patch) setSelectedTemplate(null);
  }, []);

  const applyTemplate = (t: Template) => {
    if (t.id === selectedTemplate) return;
    const before = letter;
    const wasCustom = selectedTemplate === null;
    setLetter((old) => ({ ...old, title: t.title, message: t.message, wish: t.wish }));
    setSelectedTemplate(t.id);
    if (wasCustom)
      toast(`“${t.name}” загварыг ашиглалаа`, {
        id: "template-change",
        description: "Гарчиг, захиа, ерөөлийг сольсон.",
        action: {
          label: "Буцаах",
          onClick: () => {
            setLetter((old) => ({ ...old, title: before.title, message: before.message, wish: before.wish }));
            setSelectedTemplate(null);
          },
        },
      });
  };

  const create = () => {
    if (shortId) {
      window.location.assign("/");
      return;
    }
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setRoute({ kind: "compose" });
    window.scrollTo({ top: 0 });
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={route.kind}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {route.kind === "loading" && <Loading />}
          {route.kind === "compose" && (
            <div className="link-loading hidden">
              <Loading />
            </div>
          )}

          {route.kind === "invalid" && <Invalid reason={route.reason} onCreate={create} />}

          {route.kind === "sealed" && (
            <UnlockScreen
              token={route.token}
              onCreate={create}
              onUnlock={(opened) => {
                // Ignore if the reader navigated away while it was opening.
                if (shortId || window.location.hash === "#sealed=" + route.token) setRoute({ kind: "letter", letter: opened });
              }}
            />
          )}

          {route.kind === "letter" && <Recipient letter={route.letter} onCreate={create} />}

          {route.kind === "compose" && (
            <div className="compose-root relative">
              <SiteHeader />
              <main>
                <Hero onDemo={() => setPreview(demoLetter)} />
                <section id="editor" aria-labelledby="editor-title" className="mx-auto max-w-6xl scroll-mt-4 px-5 pt-10 pb-16 sm:pt-14 sm:pb-20">
                  <div className="mb-10 max-w-2xl">
                    <h2 id="editor-title" className="font-display text-[30px] leading-tight font-semibold sm:text-[36px]">
                      Захиагаа бичье
                    </h2>
                    <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
                      Хэнд зориулж байгаагаа бичээд, хамтдаа өнгөрүүлсэн нэг мөчөө дурсаж эхлээрэй.
                    </p>
                  </div>

                  <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
                    <Editor
                      letter={letter}
                      onChange={update}
                      selectedTemplate={selectedTemplate}
                      onTemplate={applyTemplate}
                      saveDraft={saveDraft}
                      onSaveDraftChange={setSaveDraft}
                      storageOK={storageOK}
                      onPreview={() => setPreview(letter)}
                      onFieldFocus={(name) => setFollow({ step: fieldStep[name], at: Date.now() })}
                      onShared={(result) => {
                        toast.dismiss("template-change");
                        setShare(result);
                        setSavedPoint(letter);
                      }}
                    />
                    <aside aria-label="Урьдчилсан харагдац" className="hidden lg:sticky lg:top-6 lg:block">
                      <p className="mb-3 text-[15px] font-medium">Хүлээн авагч ингэж харна</p>
                      {wide ? <PreviewFrame letter={letter} follow={follow} /> : <div className="h-[652px]" />}
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        Сумыг дарж эсвэл хажуу тийш шударч хуудсаа эргүүлээрэй.
                      </p>
                    </aside>
                  </div>
                </section>
              </main>
              <SiteFooter />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {route.kind === "compose" && previewMounted && <PreviewDialog letter={preview} onClose={() => setPreview(null)} />}

      {route.kind === "compose" && shareMounted && (
        <ShareDialog
          open={!!share}
          onOpenChange={(open) => !open && setShare(null)}
          url={share?.url ?? ""}
          short={share?.short ?? true}
          isProtected={share?.isProtected ?? true}
          recipient={letter.to}
          themeId={letter.theme}
        />
      )}
    </MotionConfig>
  );
}

/** Live preview in a phone-like bezel; it gives a little shake when the theme changes. */
function PreviewFrame({ letter, follow }: { letter: Letter; follow: Follow }) {
  const [scope, animate] = useAnimate();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    animate(scope.current, { rotate: [0, -2.5, 1.5, 0], scale: [1, 0.98, 1.01, 1] }, { duration: 0.5 });
  }, [letter.theme, animate, scope]);
  return (
    <div ref={scope} className="rounded-[28px] bg-night-deep p-1.5 shadow-[0_30px_60px_-30px_rgb(15_19_48/0.6)]">
      <LetterReader letter={letter} follow={follow} />
    </div>
  );
}

function Recipient({ letter, onCreate }: { letter: Letter; onCreate: () => void }) {
  return (
    <main
      data-letter-theme={letter.theme}
      className="relative flex min-h-dvh flex-col items-center px-2 pt-4 pb-8 sm:px-4"
      style={{ background: "var(--lt-from)", color: "var(--lt-fg)" }}
    >
      <Snowfall fixed color={letter.theme === "snow" ? "47,95,191" : "255,255,255"} density={0.8} />
      <div className="relative mb-4 flex w-full max-w-md items-center px-1">
        <Logo className="text-[15px]" />
      </div>
      <div className="relative w-full max-w-md shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)]">
        <LetterReader
          letter={letter}
          variant="full"
          keyboard
          onCreate={onCreate}
          className="min-h-[max(520px,calc(100svh-4.25rem))]"
        />
      </div>
      <p className="relative mt-6 max-w-sm text-center font-serif text-base italic opacity-80">
        Зарим үгийг зурвасаар биш, захиагаар хэлмээр санагддаг.
      </p>
    </main>
  );
}

function Loading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-night text-white">
      <div className="text-center">
        <Logo />
        <p className="mt-3 text-[15px] text-night-fg">Ачаалж байна…</p>
      </div>
    </main>
  );
}

const invalidText = {
  gone: "Ийм захиа олдсонгүй. Холбоосын хугацаа дууссан эсвэл буруу хуулагдсан байж магадгүй.",
  offline: "Захиаг ачаалж чадсангүй. Интернэт холболтоо шалгаад хуудсаа дахин ачаална уу.",
  broken: "Холбоос бүрэн хуулагдаагүй эсвэл гэмтсэн байна. Илгээгчээс холбоосыг дахин авч, бүтнээр нь хуулж нээнэ үү.",
};

function Invalid({ reason, onCreate }: { reason?: "gone" | "offline"; onCreate: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col bg-night text-white">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-5">
        <Logo />
      </header>
      <div className="mx-auto flex max-w-md flex-1 flex-col justify-center px-5 pb-24">
        <h1 className="font-display text-[28px] leading-tight font-semibold">Захиа нээгдсэнгүй</h1>
        <p className="mt-4 text-base leading-relaxed text-night-fg">
          {invalidText[reason ?? "broken"]}
        </p>
        <Button onClick={onCreate} size="lg" className={cn(chunky, "mt-8 h-12 self-start px-7 text-base font-semibold hover:bg-[#ff9d3a]")}>
          Өөрөө захиа бичих
        </Button>
      </div>
    </main>
  );
}
