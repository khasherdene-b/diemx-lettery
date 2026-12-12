/**
 * Server-side store for short links. It only ever holds encrypted letter
 * tokens (see isStorableToken): the key or password never reaches the server.
 *
 * Backend, chosen from the environment:
 * - Postgres (Neon) when DATABASE_URL (or POSTGRES_URL) is set, as the Vercel
 *   Neon integration does. Tables are created on first use; see SCHEMA.
 * - otherwise files under LETTERS_DATA_DIR (default .data/letters), for
 *   `pnpm dev` and a single self-hosted server;
 * - on Vercel without a database there is no durable disk, so the store
 *   reports itself unavailable and the app falls back to long links.
 *
 * Server only: never import this from a client component.
 */
import { createHash, randomInt } from "node:crypto";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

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

export interface Store {
  /** Saves under a new id; false if the id is taken. */
  create(id: string, token: string): Promise<boolean>;
  get(id: string): Promise<string | null>;
  /** Counts one hit for `client`; true while within the limit. */
  allow(client: string): Promise<boolean>;
}

/** Rate-limit keys may sit in a database, so keep a hash there, not the IP address. */
const hashClient = (client: string) => createHash("sha256").update(`letterly-rl:${client}`).digest("base64url").slice(0, 32);

/* ── Postgres ─────────────────────────────────────────────────────────── */

export const SCHEMA = [
  `create table if not exists letters (
     id          text primary key,
     token       text not null,
     created_at  timestamptz not null default now(),
     expires_at  timestamptz not null
   )`,
  `create index if not exists letters_expires_at_idx on letters (expires_at)`,
  `create table if not exists letter_rate_limits (
     key          text primary key,
     count        integer not null,
     window_ends  timestamptz not null
   )`,
];

export const SQL = {
  insert: `insert into letters (id, token, expires_at)
           values ($1, $2, now() + make_interval(secs => $3))
           on conflict (id) do nothing
           returning id`,
  select: `select token from letters where id = $1 and expires_at > now()`,
  // One atomic statement: start a new window when the old one has passed, else count up.
  hit: `insert into letter_rate_limits as r (key, count, window_ends)
        values ($1, 1, now() + make_interval(secs => $2))
        on conflict (key) do update set
          count       = case when r.window_ends < now() then 1 else r.count + 1 end,
          window_ends = case when r.window_ends < now() then excluded.window_ends else r.window_ends end
        returning count`,
  // Housekeeping, run now and then on writes: expired rows are never served anyway.
  sweep: `with gone as (delete from letters where expires_at < now())
          delete from letter_rate_limits where window_ends < now()`,
};

type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

export function postgresStore(query: Query): Store {
  let ready: Promise<void> | null = null;
  const run: Query = async (text, params) => {
    ready ??= (async () => {
      for (const statement of SCHEMA) await query(statement);
    })().catch((e) => {
      ready = null; // try again on the next request
      throw e;
    });
    try {
      await ready;
      return await query(text, params);
    } catch (e) {
      throw e instanceof StoreUnavailable ? e : new StoreUnavailable(`Postgres: ${(e as Error).message}`);
    }
  };
  return {
    async create(id, value) {
      const rows = await run(SQL.insert, [id, value, TTL_SECONDS]);
      if (randomInt(50) === 0) run(SQL.sweep).catch(() => {});
      return rows.length === 1;
    },
    async get(id) {
      const [row] = await run(SQL.select, [id]);
      return typeof row?.token === "string" ? row.token : null;
    },
    async allow(client) {
      const [row] = await run(SQL.hit, [hashClient(client), RATE_WINDOW]);
      return Number(row?.count) <= RATE_LIMIT;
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
    async allow(client) {
      const key = hashClient(client);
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
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (url) {
    const sql = neon(url);
    return (cached = postgresStore((text, params) => sql.query(text, params) as Promise<Record<string, unknown>[]>));
  }
  if (process.env.VERCEL)
    throw new StoreUnavailable("Short links on Vercel need a database: connect Neon so DATABASE_URL is set.");
  // Runtime data, not code: keep the build from tracing (and bundling) the whole project.
  return (cached = fileStore(path.resolve(/*turbopackIgnore: true*/ process.env.LETTERS_DATA_DIR ?? ".data/letters")));
}

/** For tests. */
export function resetStore() {
  cached = null;
}
