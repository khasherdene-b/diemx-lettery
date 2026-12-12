import type { Metadata } from "next";
import { LetterlyApp } from "@/components/letterly/letterly-app";

const title = "Чамд шинэ оны захиа ирлээ";
const description = "Нээгээд уншаарай. Энэ захиа зөвхөн чамд зориулагдсан.";

// The card from app/l/opengraph-image.tsx; listed here because a page's own openGraph replaces inherited images.
const images = [{ url: "/l/opengraph-image", width: 1200, height: 630, alt: "Чамд шинэ оны захиа ирлээ", type: "image/png" }];

// Letters are private: never indexed, and the shared card names no one.
export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: { type: "website", siteName: "diemx-lettery", locale: "mn_MN", title, description, images },
  twitter: { card: "summary_large_image", title, description, images },
};

/** Short link: /l/<id> (password letter) or /l/<id>#<key>. The page fetches the encrypted letter itself. */
export default async function ShortLetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LetterlyApp shortId={id} />;
}
