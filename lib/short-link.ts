/** Client side of short links: the letter is encrypted before it leaves the browser. */
import { sealWithKey, type Letter } from "@/lib/letter";

async function store(token: string): Promise<string> {
  const res = await fetch("/api/letters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) throw new Error(`Short link failed: ${res.status}`);
  const { id } = (await res.json()) as { id?: unknown };
  if (typeof id !== "string") throw new Error("Short link failed");
  return id;
}

/** Password letter: the link carries no secret at all. */
export async function shortLinkForSealed(origin: string, sealedToken: string): Promise<string> {
  return `${origin}/l/${await store(sealedToken)}`;
}

/** Open letter: a fresh random key goes in the fragment, which browsers never send to the server. */
export async function shortLinkForOpen(origin: string, letter: Letter): Promise<string> {
  const { token, key } = await sealWithKey(letter);
  return `${origin}/l/${await store(token)}#${key}`;
}

export class LetterNotFound extends Error {}

export async function fetchStoredToken(id: string): Promise<string> {
  const res = await fetch(`/api/letters/${encodeURIComponent(id)}`);
  if (res.status === 404) throw new LetterNotFound();
  if (!res.ok) throw new Error(`Letter fetch failed: ${res.status}`);
  const { token } = (await res.json()) as { token?: unknown };
  if (typeof token !== "string") throw new Error("Letter fetch failed");
  return token;
}
