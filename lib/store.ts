/**
 * Server-side store for short links. It only ever holds encrypted letter
 * tokens (see isStorableToken): the key or password never reaches the server.
 *
 * Backend, chosen from the environment:
 * - Redis over Upstash's REST API when UPSTASH_REDIS_REST_URL / _TOKEN are set
 *   (or KV_REST_API_URL / _TOKEN, as the Vercel marketplace names them);
 * - otherwise files under LETTERS_DATA_DIR (default .data/letters), fine for
 *   `pnpm dev` and a single self-hosted server;
 * - on Vercel without Redis there is no durable disk, so the store reports
 *   itself unavailable and the app falls back to long links.
 *
 * Server only: never import this from a client component.
 */
import { randomInt } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/** Letters live a year, long enough for any New Year's letter to be read. */
export const TTL_SECONDS = 365 * 24 * 60 * 60;
/** New short links per client per hour. */
export const RATE_LIMIT = 30;
const RATE_WINDOW = 60 * 60;

const ALPHABET = "23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O, 1/l/I
export const ID_LENGTH = 8; // 56^8 ≈ 10^14
export const isLetterId = (id: unknown): id is string =>
  typeof id === "string" && id.length === ID_LENGTH && [...id].every((c) => ALPHABET.includes(c));

export function newLetterId(): string {
  return Array.from({ length: ID_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

export class StoreUnavailable extends Error {}

interface Store {
  /** Saves under a new id; false if the id is taken. */
  create(id: string, token: string): Promise<boolean>;
  get(id: string): Promise<string | null>;
  /** Counts one hit for `key`; true while within the limit. */
  allow(key: string): Promise<boolean>;
}

/* ── Redis (Upstash REST) ─────────────────────────────────────────────── */

function redisStore(url: string, token: string): Store {
  async function call(commands: (string | number)[][]): Promise<unknown[]> {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!res.ok) throw new StoreUnavailable(`Redis HTTP ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const failed = out.find((r) => r.error);
    if (failed) throw new StoreUnavailable(`Redis: ${failed.error}`);
    return out.map((r) => r.result);
  }
  return {
    async create(id, value) {
      const [result] = await call([["SET", `letter:${id}`, value, "EX", TTL_SECONDS, "NX"]]);
      return result === "OK";
    },
    async get(id) {
      const [result] = await call([["GET", `letter:${id}`]]);
      return typeof result === "string" ? result : null;
    },
    async allow(key) {
      const [count] = await call([
        ["INCR", `rl:${key}`],
        ["EXPIRE", `rl:${key}`, RATE_WINDOW, "NX"],
      ]);
      return Number(count) <= RATE_LIMIT;
    },
  };
}

/* ── Files (dev / single server) ──────────────────────────────────────── */

function fileStore(dir: string): Store {
  const hits = new Map<string, { count: number; until: number }>();
  const file = (id: string) => path.join(dir, `${id}.txt`);
  return {
    async create(id, value) {
      await mkdir(dir, { recursive: true });
      try {
        await writeFile(file(id), value, { flag: "wx" });
        return true;
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "EEXIST") return false;
        throw e;
      }
    },
    async get(id) {
      try {
        const { mtimeMs } = await stat(file(id));
        if (Date.now() - mtimeMs > TTL_SECONDS * 1000) {
          await unlink(file(id)).catch(() => {});
          return null;
        }
        return await readFile(file(id), "utf8");
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw e;
      }
    },
    async allow(key) {
      const now = Date.now();
      const entry = hits.get(key);
      if (!entry || entry.until < now) {
        hits.set(key, { count: 1, until: now + RATE_WINDOW * 1000 });
        return true;
      }
      entry.count++;
      return entry.count <= RATE_LIMIT;
    },
  };
}

let cached: Store | null = null;

export function getStore(): Store {
  if (cached) return cached;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return (cached = redisStore(url, token));
  if (process.env.VERCEL)
    throw new StoreUnavailable("Short links need Redis on Vercel: set UPSTASH_REDIS_REST_URL and _TOKEN.");
  return (cached = fileStore(path.resolve(process.env.LETTERS_DATA_DIR ?? ".data/letters")));
}

/** For tests. */
export function resetStore() {
  cached = null;
}
