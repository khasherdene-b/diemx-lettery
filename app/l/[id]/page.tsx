import { LetterlyApp } from "@/components/letterly/letterly-app";

/** Short link: /l/<id> (password letter) or /l/<id>#<key>. The page fetches the encrypted letter itself. */
export default async function ShortLetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LetterlyApp shortId={id} />;
}
