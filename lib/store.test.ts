import { describe, expect, it } from "vitest";
import { RATE_LIMIT, SCHEMA, SQL, StoreUnavailable, TTL_SECONDS, postgresStore } from "./store";

/** Records queries and answers them from a script. */
function fakeDb(answer: (text: string, params?: unknown[]) => Record<string, unknown>[] | Error) {
  const log: { text: string; params?: unknown[] }[] = [];
  const query = async (text: string, params?: unknown[]) => {
    log.push({ text, params });
    const out = answer(text, params);
    if (out instanceof Error) throw out;
    return out;
  };
  return { log, store: postgresStore(query) };
}

describe("Postgres store", () => {
  it("creates its tables once, before the first query", async () => {
    const { log, store } = fakeDb(() => [{ id: "x" }]);
    await store.create("abcdefgh", "3.iv.ct");
    await store.create("bcdefghi", "3.iv.ct");
    expect(log.slice(0, SCHEMA.length).map((q) => q.text)).toEqual(SCHEMA);
    expect(log.filter((q) => SCHEMA.includes(q.text))).toHaveLength(SCHEMA.length);
  });

  it("inserts with a TTL and reports a taken id", async () => {
    let taken = false;
    const { log, store } = fakeDb((text) => (text === SQL.insert ? (taken ? [] : [{ id: "abcdefgh" }]) : []));
    expect(await store.create("abcdefgh", "3.iv.ct")).toBe(true);
    expect(log.find((q) => q.text === SQL.insert)?.params).toEqual(["abcdefgh", "3.iv.ct", TTL_SECONDS]);
    taken = true;
    expect(await store.create("abcdefgh", "3.iv.ct")).toBe(false);
  });

  it("reads a token, or null", async () => {
    let rows: Record<string, unknown>[] = [{ token: "2.a.b.c" }];
    const { store } = fakeDb(() => rows);
    expect(await store.get("abcdefgh")).toBe("2.a.b.c");
    rows = [];
    expect(await store.get("abcdefgh")).toBeNull();
  });

  it("rate-limits on a hashed client key", async () => {
    let count = 1;
    const { log, store } = fakeDb((text) => (text === SQL.hit ? [{ count }] : []));
    expect(await store.allow("203.0.113.7")).toBe(true);
    const params = log.find((q) => q.text === SQL.hit)?.params ?? [];
    expect(String(params[0])).not.toContain("203.0.113.7");
    count = RATE_LIMIT + 1;
    expect(await store.allow("203.0.113.7")).toBe(false);
  });

  it("turns database errors into StoreUnavailable and retries setup next time", async () => {
    let down = true;
    const { log, store } = fakeDb(() => (down ? new Error("connection refused") : [{ token: "t" }]));
    await expect(store.get("abcdefgh")).rejects.toBeInstanceOf(StoreUnavailable);
    down = false;
    expect(await store.get("abcdefgh")).toBe("t");
    expect(log.filter((q) => q.text === SCHEMA[0]).length).toBe(2);
  });
});
