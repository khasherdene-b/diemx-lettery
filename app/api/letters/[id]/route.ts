import { StoreUnavailable, getStore, isLetterId } from "@/lib/store";

/** GET → 200 { token } (still encrypted), 404 if unknown or expired. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isLetterId(id)) return Response.json({ error: "not_found" }, { status: 404 });
  try {
    const token = await getStore().get(id);
    if (!token) return Response.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
    // A stored letter never changes, and it is useless without its key or password.
    return Response.json({ token }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (e) {
    if (!(e instanceof StoreUnavailable)) console.error("short link store", e);
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
