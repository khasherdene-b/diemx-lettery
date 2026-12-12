import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET } from "@/app/api/letters/[id]/route";
import { POST } from "@/app/api/letters/route";
import { initialLetter, isStorableToken, normalizeLetter, openWithKey, parseKeyed, sealLetter, sealWithKey } from "./letter";
import { RATE_LIMIT, isLetterId, resetStore } from "./store";

const long = { ...initialLetter, to: "Найз", message: "Шинэ онд😀\n".repeat(1000) };

describe("key-sealed letters (v3)", () => {
  it("round-trips, and fails with the wrong key or a changed token", async () => {
    const { token, key } = await sealWithKey(long);
    expect(key).toMatch(/^[\w-]{22}$/);
    expect(await openWithKey(token, key)).toEqual(normalizeLetter(long));
    const other = await sealWithKey(long);
    await expect(openWithKey(token, other.key)).rejects.toThrow();
    const [v, iv, ct] = token.split(".");
    const flipped = [v, iv, (ct[0] === "A" ? "B" : "A") + ct.slice(1)].join(".");
    await expect(openWithKey(flipped, key)).rejects.toThrow();
  });

  it("accepts only well-formed v2/v3 tokens for storage", async () => {
    expect(isStorableToken((await sealWithKey(initialLetter)).token)).toBe(true);
    expect(isStorableToken(await sealLetter(initialLetter, "violet river moonstone"))).toBe(true);
    for (const bad of [null, 42, "", "3.a.b", "2.a.b.c", "hello", "3." + "A".repeat(16) + ".AAAA", "4.AAAAAAAAAAAAAAAA.AAAA"])
      expect(isStorableToken(bad)).toBe(false);
    expect(() => parseKeyed("3.x.y.z")).toThrow();
  });
});

describe("short-link API", () => {
  let dir = "";
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "letters-"));
    process.env.LETTERS_DATA_DIR = dir;
    resetStore();
  });
  afterAll(async () => {
    await rm(dir, { recursive: true, force: true });
    delete process.env.LETTERS_DATA_DIR;
    resetStore();
  });

  const post = (body: string, ip = "1.1.1.1") =>
    POST(new Request("http://x/api/letters", { method: "POST", body, headers: { "x-forwarded-for": ip } }));
  const get = (id: string) => GET(new Request(`http://x/api/letters/${id}`), { params: Promise.resolve({ id }) });

  it("stores an encrypted letter and serves it back by a short id", async () => {
    const { token, key } = await sealWithKey(long);
    const res = await post(JSON.stringify({ token }));
    expect(res.status).toBe(201);
    const { id } = await res.json();
    expect(isLetterId(id)).toBe(true);
    const back = await get(id);
    expect(back.status).toBe(200);
    expect(await openWithKey((await back.json()).token, key)).toEqual(normalizeLetter(long));
  });

  it("rejects junk, oversize bodies and unknown ids", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post(JSON.stringify({ token: "plain text letter" }))).status).toBe(400);
    expect((await post(JSON.stringify({ token: "3." + "A".repeat(200_000) }))).status).toBe(413);
    expect((await get("../../etc")).status).toBe(404);
    expect((await get("abcdefgh")).status).toBe(404);
  });

  it("rate-limits each client", async () => {
    const { token } = await sealWithKey(initialLetter);
    const body = JSON.stringify({ token });
    const codes = [];
    for (let i = 0; i <= RATE_LIMIT; i++) codes.push((await post(body, "9.9.9.9")).status);
    expect(codes.slice(0, RATE_LIMIT).every((c) => c === 201)).toBe(true);
    expect(codes.at(-1)).toBe(429);
    expect((await post(body, "8.8.8.8")).status).toBe(201);
  });
});
