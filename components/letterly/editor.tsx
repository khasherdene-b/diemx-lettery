"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { TemplatePicker, ThemePicker } from "@/components/letterly/pickers";
import { chunky } from "@/components/letterly/styles";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  MIN_PASSWORD,
  limits,
  makeShareUrl,
  sealLetter,
  sealedUrlFromToken,
  templates,
  type Letter,
  type Template,
  type TextField,
} from "@/lib/letter";
import { shortLinkForOpen, shortLinkForSealed } from "@/lib/short-link";
import { generatePassphrase, passwordStrength, strengthLabels } from "@/lib/passphrase";
import { cn } from "@/lib/utils";

export interface ShareResult {
  url: string;
  isProtected: boolean;
  /** False when the short-link service was unreachable and the long link is given instead. */
  short: boolean;
}

interface EditorProps {
  letter: Letter;
  onChange: (patch: Partial<Letter>) => void;
  selectedTemplate: string | null;
  onTemplate: (t: Template) => void;
  saveDraft: boolean;
  onSaveDraftChange: (value: boolean) => void;
  storageOK: boolean;
  onPreview: () => void;
  onShared: (result: ShareResult) => void;
  /** Called with the field name when a letter field gets focus. */
  onFieldFocus?: (name: TextField) => void;
}

const inputClass =
  "scroll-mt-8 scroll-mb-48 rounded-xl border-input bg-card px-4 text-base shadow-none md:text-base placeholder:text-muted-foreground/70 hover:border-foreground/35 focus-visible:border-ring focus-visible:ring-ring/25";

export function Editor({
  letter,
  onChange,
  selectedTemplate,
  onTemplate,
  saveDraft,
  onSaveDraftChange,
  storageOK,
  onPreview,
  onShared,
  onFieldFocus,
}: EditorProps) {
  const [isProtected, setIsProtected] = useState(true);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [pending, setPending] = useState<Template | null>(null);
  const [attempted, setAttempted] = useState(false);
  const missing = [
    !letter.to.trim() && "хэнд",
    !letter.from.trim() && "хэнээс",
    !letter.message.trim() && "захиа",
  ].filter(Boolean) as string[];
  const passwordShort = isProtected && password.length < MIN_PASSWORD;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    // Validate on submit and send focus to the first field that needs attention.
    if (missing.length || passwordShort) {
      setAttempted(true);
      setError(
        missing.length
          ? `Дараах талбарыг бөглөнө үү: ${missing.join(", ")}.`
          : `Нууц үг хамгийн багадаа ${MIN_PASSWORD} тэмдэгт байх ёстой.`,
      );
      const target = !letter.to.trim()
        ? "to"
        : !letter.from.trim()
          ? "from"
          : !letter.message.trim()
            ? "message"
            : "seal-pass";
      (e.currentTarget.querySelector(`[name="${target}"]`) as HTMLElement | null)?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const origin = window.location.origin;
      const sealed = isProtected ? await sealLetter(letter, password) : null;
      let url: string;
      let short = true;
      try {
        url = sealed ? await shortLinkForSealed(origin, sealed) : await shortLinkForOpen(origin, letter);
      } catch {
        // Short links need the server; the long link always works on its own.
        short = false;
        url = sealed ? sealedUrlFromToken(window.location.href, sealed) : makeShareUrl(window.location.href, letter);
      }
      setPassword("");
      setShowPassword(false);
      onShared({ url, isProtected, short });
    } catch {
      setError(
        !globalThis.crypto?.subtle
          ? "Шифрлэлт зөвхөн HTTPS холболт дээр ажиллана. Хуудсаа https:// хаягаар нээнэ үү."
          : "Холбоос үүсгэж чадсангүй. Хуудсаа дахин ачаалаад оролдоно уу.",
      );
    } finally {
      setBusy(false);
    }
  }

  const field = (name: TextField) => ({
    name,
    value: letter[name],
    attempted,
    onChange: (value: string) => onChange({ [name]: value }),
  });

  return (
    <form
      onSubmit={submit}
      noValidate
      onChangeCapture={() => setError("")}
      onFocusCapture={(e) => {
        const name = (e.target as HTMLElement).getAttribute("name");
        if (name && name in letter && name !== "theme") onFieldFocus?.(name as TextField);
      }}
      className="rounded-2xl border border-border bg-card"
    >
      <Dialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl" showCloseButton={false}>
          <DialogTitle>«{pending?.name}» загварыг ашиглах уу?</DialogTitle>
          <DialogDescription>
            Одоогийн гарчиг, захиа, ерөөл солигдоно. Нэрс болон өнгө хэвээр үлдэнэ.
          </DialogDescription>
          <div className="space-y-3 rounded-xl bg-secondary p-4 font-serif">
            <strong>{pending?.title || "Хоосон хуудас"}</strong>
            <p className="whitespace-pre-line">{pending?.message}</p>
            <p className="italic">{pending?.wish}</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPending(null)}>Бичсэнээ үлдээх</Button>
            <Button type="button" onClick={() => { if (pending) onTemplate(pending); setPending(null); }}>Солих</Button>
          </div>
        </DialogContent>
      </Dialog>
      <Step n={1} title="Юу хэлэх вэ?" hint="Бэлэн загвараас сонгоод өөрийнхөөрөө засаарай.">
        <TemplatePicker templates={templates} value={selectedTemplate} onChange={(next) => {
          if (!selectedTemplate && (letter.title || letter.message || letter.wish)) setPending(next);
          else onTemplate(next);
        }} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field {...field("to")} label="Хэнд" placeholder="Жишээ нь: Ээж…" required />
          <Field {...field("from")} label="Хэнээс" placeholder="Таны нэр…" required />
        </div>
        <Field {...field("title")} label="Гарчиг" placeholder="Жишээ нь: Дурсамж дүүрэн нэгэн жил…" />
        <Field {...field("message")} label="Захиа" placeholder="Сэтгэлийн үгээ энд бичээрэй…" multiline rows={8} required />
        <Field
          {...field("wish")}
          label="Шинэ оны ерөөл"
          placeholder="Жишээ нь: Эрүүл энх, аз жаргалтай байгаарай…"
          multiline
          rows={3}
        />
      </Step>

      <Step n={2} title="Өнгө төрх" hint="Захиандаа тохирох өнгө, чимэглэлийг сонгоорой.">
        <ThemePicker value={letter.theme} onChange={(theme) => onChange({ theme })} />
      </Step>

      <Step n={3} title="Нууцлал" hint="Захиагаа хэн уншиж болохыг сонгоорой.">
        <div className="flex items-start justify-between gap-6">
          <Label htmlFor="protect" className="block cursor-pointer text-base font-normal">
            <span className="block font-medium">Нууц үгээр хамгаалах</span>
            <span className="mt-0.5 block text-[15px] text-muted-foreground">
              Нууц үгийг мэдэх хүн л захиаг уншина.
            </span>
          </Label>
          <Switch
            id="protect"
            checked={isProtected}
            disabled={busy}
            onCheckedChange={(v) => {
              setIsProtected(v);
              setPassword("");
              setError("");
            }}
            className="mt-1"
          />
        </div>

        {isProtected ? (
          <PasswordField
            value={password}
            onChange={setPassword}
            show={showPassword}
            onToggleShow={() => setShowPassword((v) => !v)}
            disabled={busy}
          />
        ) : (
          <p className="rounded-lg bg-[#fff4e5] px-4 py-3 text-[15px] text-[#7a4100]">
            Хамгаалалтгүй бол холбоос авсан хэн ч захиаг уншиж чадна. Хувийн мэдээлэл бүү бичээрэй.
          </p>
        )}

        <div className="flex items-start gap-3 border-t border-border pt-5">
          <Checkbox
            id="save-draft"
            checked={saveDraft}
            onCheckedChange={(v) => onSaveDraftChange(v === true)}
            className="mt-1"
          />
          <Label htmlFor="save-draft" className="block cursor-pointer text-base font-normal">
            <span className="block">Нооргоо энэ төхөөрөмж дээр хадгалах</span>
            <span className="mt-0.5 block text-[15px] text-muted-foreground">
              {storageOK
                ? "Ноорог шифрлэгдэхгүй тул зөвхөн хувийн төхөөрөмждөө хадгалаарай."
                : "Хөтөч нооргийг хадгалж чадсангүй. Хуудсыг хаахаас өмнө захиагаа хуулж аваарай."}
            </span>
          </Label>
        </div>
      </Step>

      <div className="sticky bottom-0 z-20 rounded-b-2xl border-t border-border bg-card/95 px-5 py-4 backdrop-blur-sm sm:px-8">
        <div className="mb-3 flex items-center justify-between gap-3 text-sm">
          <span role="status" className="text-muted-foreground">
            {missing.length || passwordShort
              ? `Бөглөх талбар · ${missing.length + Number(passwordShort)}`
              : "Захиа бэлэн боллоо"}
          </span>
          {(missing.length > 0 || passwordShort) && (
            <button type="button" className="min-h-8 font-medium text-[#2b54c8] underline underline-offset-4"
              onClick={(event) => {
                const name = !letter.to.trim() ? "to" : !letter.from.trim() ? "from" : !letter.message.trim() ? "message" : "seal-pass";
                event.currentTarget.form?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
              }}>
              {missing.length ? "Бөглөх" : "Нууц үг оруулах"}
            </button>
          )}
        </div>
        <p role="alert" aria-live="polite" className={cn("text-[15px] text-destructive", error && "mb-3")}>
          {error}
        </p>
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" size="lg" onClick={onPreview} className="h-12 rounded-full border-input px-5 text-base">
            <Eye aria-hidden="true" />
            <span className="hidden sm:inline">Урьдчилан харах</span>
            <span className="sr-only sm:hidden">Урьдчилан харах</span>
          </Button>
          <Button type="submit" size="lg" disabled={busy} className={cn(chunky, "h-12 flex-1 px-3 sm:px-7 text-base font-semibold hover:bg-[#ff9d3a] sm:flex-none")}>
            {busy ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" /> Шифрлэж байна…
              </>
            ) : (
              "Холбоос үүсгэх"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Step({ n, title, hint, children }: { n: number; title: string; hint: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-border px-5 py-8 last-of-type:border-b-0 sm:px-8">
      {/* float keeps the legend in normal flow across browsers */}
      <legend className="float-left w-full">
        <span className="flex items-start gap-4">
          <span
            className="mt-0.5 grid size-10 shrink-0 -rotate-6 place-items-center rounded-full bg-primary font-display text-lg font-semibold text-night shadow-[0_3px_0_0_#b65d06] tabular-nums"
            aria-hidden="true"
          >
            {n}
          </span>
          <span>
            <span className="block font-display text-xl font-semibold">{title}</span>
            <span className="mt-1 block text-[15px] text-muted-foreground">{hint}</span>
          </span>
        </span>
      </legend>
      <div className="clear-left space-y-6 pt-6">{children}</div>
    </fieldset>
  );
}

interface FieldProps {
  name: TextField;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  attempted: boolean;
}

function Field({ name, label, value, onChange, placeholder, multiline, rows, required, attempted }: FieldProps) {
  const id = useId();
  const max = limits[name];
  const invalid = attempted && required && !value.trim();
  const near = value.length / max > 0.9;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id} className="text-[15px] font-medium">
          {label}
          {!required && <span className="font-normal text-muted-foreground">(заавал биш)</span>}
        </Label>
        <span className={cn("text-sm tabular-nums", near ? "text-[#a64b00]" : "text-muted-foreground")}>
          {value.length}/{max}
        </span>
      </div>
      {invalid && <p id={id + "-error"} className="text-sm text-destructive">{label} талбарыг бөглөөрэй.</p>}
      {multiline ? (
        <Textarea
          id={id}
          name={name}
          value={value}
          rows={rows}
          maxLength={max}
          required={required}
          aria-invalid={invalid}
          aria-describedby={invalid ? id + "-error" : undefined}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, "min-h-0 py-3 leading-relaxed break-words", name === "message" && "font-serif text-[17px] leading-[1.75] md:text-[17px]")}
        />
      ) : (
        <Input
          id={id}
          name={name}
          value={value}
          maxLength={max}
          required={required}
          aria-invalid={invalid}
          aria-describedby={invalid ? id + "-error" : undefined}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, "h-12")}
        />
      )}
    </div>
  );
}

const strengthColors = ["bg-border", "bg-[#d9442f]", "bg-[#e5a11a]", "bg-[#4f9a5d]", "bg-pine"];

function PasswordField({
  value,
  onChange,
  show,
  onToggleShow,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggleShow: () => void;
  disabled: boolean;
}) {
  const strength = passwordStrength(value);
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor="seal-pass" className="text-[15px] font-medium">
          Нууц үг
        </Label>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            onChange(generatePassphrase());
            if (!show) onToggleShow();
          }}
          className="rounded-sm text-[15px] font-medium text-[#2b54c8] underline decoration-[#2b54c8]/40 underline-offset-4 hover:decoration-[#2b54c8] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Нууц үг санал болгох
        </button>
      </div>
      <div className="relative">
        <Input
          id="seal-pass"
          name="seal-pass"
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          minLength={MIN_PASSWORD}
          maxLength={256}
          required
          disabled={disabled}
          placeholder={`Хамгийн багадаа ${MIN_PASSWORD} тэмдэгт…`}
          autoComplete="new-password"
          spellCheck={false}
          aria-describedby="seal-pass-help"
          className={cn(inputClass, "h-12 pr-12")}
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={show ? "Нууц үгийг нуух" : "Нууц үгийг харах"}
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {show ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
        </button>
      </div>
      {value && (
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={cn("h-1 flex-1 rounded-full transition-colors", strength >= i ? strengthColors[strength] : "bg-border")}
              />
            ))}
          </div>
          <span className="w-24 text-right text-sm text-muted-foreground" aria-live="polite">
            {strengthLabels[strength]}
          </span>
        </div>
      )}
      <p id="seal-pass-help" className="text-[15px] leading-relaxed text-muted-foreground">
        Хоорондоо холбоогүй хэдэн үгийг нийлүүлбэл санахад амар, таахад хэцүү. Нууц үгээ холбоосоос тусад нь
        илгээгээрэй. Мартвал сэргээх боломжгүй.
      </p>
    </div>
  );
}
