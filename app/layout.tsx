import type { Metadata, Viewport } from "next";
import { Caveat, Golos_Text, Lora, Onest } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// All four cover cyrillic-ext, which holds Mongolian Ө ө Ү ү.
// (Unbounded was dropped: its webfont has no Ө/Ү, so the browser fell back to a serif.)
// `subsets` picks what is preloaded; the other subsets still load on demand through unicode-range.
const golos = Golos_Text({
  subsets: ["cyrillic"],
  variable: "--font-golos",
  display: "swap",
});

const onest = Onest({
  subsets: ["cyrillic"],
  variable: "--font-onest",
  display: "swap",
});

// Letter-paper fonts: not on the landing page's first screen, so not preloaded.
const lora = Lora({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  preload: false,
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  preload: false,
  variable: "--font-caveat",
  display: "swap",
});

/** Absolute base for social images: set NEXT_PUBLIC_SITE_URL, else Vercel's production domain. */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const title = "diemx-lettery — Шинэ жилийн захиа";
const description = "Хэлэх гэсэн үгээ шинэ жилийн захиа болгоод нууц үгтэй холбоосоор илгээгээрэй. Бүртгэлгүй, захиа тань шифрлэгдэнэ.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "diemx-lettery",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "diemx-lettery", locale: "mn_MN", title, description, url: "/" },
  twitter: { card: "summary_large_image", title, description },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  themeColor: "#0f1330",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn" className={`${golos.variable} ${onest.variable} ${lora.variable} ${caveat.variable}`} suppressHydrationWarning>
      <head>
        {/* Long links (#letter= / #sealed=) open a letter, not the landing page: hide it before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: `if(/^#(letter|sealed)=/.test(location.hash))document.documentElement.classList.add("is-link")` }} />
      </head>
      <body>
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
