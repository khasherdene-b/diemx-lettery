import { MAX_SEALED_TOKEN, isStorableToken } from "@/lib/letter";
import { StoreUnavailable, getStore, newLetterId } from "@/lib/store";

/** POST { token } → 201 { id }. Stores an already-encrypted letter for a short link. */
export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_SEALED_TOKEN + 256) return Response.json({ error: "too_large" }, { status: 413 });

  let token: unknown;
  try {
    const body = await request.text();
    if (body.length > MAX_SEALED_TOKEN + 256) return Response.json({ error: "too_large" }, { status: 413 });
    token = (JSON.parse(body) as { token?: unknown })?.token;
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (!isStorableToken(token)) return Response.json({ error: "bad_token" }, { status: 400 });

  try {
    const store = getStore();
    const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!(await store.allow(client))) return Response.json({ error: "rate_limited" }, { status: 429 });
    for (let attempt = 0; attempt < 4; attempt++) {
      const id = newLetterId();
      if (await store.create(id, token)) return Response.json({ id }, { status: 201 });
    }
    return Response.json({ error: "busy" }, { status: 503 });
  } catch (e) {
    if (!(e instanceof StoreUnavailable)) console.error("short link store", e);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
