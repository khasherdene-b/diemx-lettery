import type { Metadata, Viewport } from "next";
import { Caveat, Golos_Text, Lora, Onest } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// All four cover cyrillic-ext, which holds Mongolian Ө ө Ү ү.
// (Unbounded was dropped: its webfont has no Ө/Ү, so the browser fell back to a serif.)
const golos = Golos_Text({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-golos",
  display: "swap",
});

const onest = Onest({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-onest",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "diemx-lettery — Шинэ жилийн захиа",
  description: "Талархал, хайр, ерөөлөө шинэ жилийн захиа болгоод нууц үгээр хамгаалсан холбоосоор илгээгээрэй.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  themeColor: "#0f1330",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn" className={`${golos.variable} ${onest.variable} ${lora.variable} ${caveat.variable}`}>
      <body>
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
