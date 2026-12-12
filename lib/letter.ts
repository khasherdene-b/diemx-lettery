import { resolveThemeId, type ThemeId } from "./themes";

export const YEAR = 2026;
export const NEXT_YEAR = YEAR + 1;

export interface Letter {
  to: string;
  from: string;
  theme: ThemeId;
  title: string;
  message: string;
  wish: string;
}

export type TextField = Exclude<keyof Letter, "theme">;

export interface Template {
  id: string;
  name: string;
  title: string;
  message: string;
  wish: string;
}

export const templates: Template[] = [
  {
    id: "gratitude",
    name: "Талархал",
    title: "Дэргэд минь байсанд баярлалаа",
    message: `Энэ оныг эргээд бодоход чамтай хамт инээлдсэн өдрүүд хамгийн түрүүнд санаанд ордог. Ярих үг олдохгүй үед ч чи дэргэд минь чимээгүйхэн суудаг байлаа.\n\nТэр бүхэн надад ямар их түшиг болсныг оны эцэст чамд хэлмээр санагдлаа.`,
    wish: `${NEXT_YEAR} онд чамд ч бас сэтгэлээ уудлан ярилцах хүн үргэлж дэргэд чинь байг.`,
  },
  {
    id: "newyear",
    name: "Шинэ оны мэнд",
    title: "Шинэ он, шинэ эхлэл!",
    message: `${YEAR} оныг чамтай хамт үдэж байгаадаа баяртай байна. Энэ жил бидэнд олон сургамж, инээд хөөр, сайхан мөчийг бэлэглэлээ.\n\nОдоо шинэ хуудсаа хамтдаа нээе.`,
    wish: "Шинэ онд эрүүл энх, аз жаргалтай байж, хүссэн бүхэн чинь биелэх болтугай!",
  },
  {
    id: "encourage",
    name: "Урам зориг",
    title: "Би чамаар бахархдаг",
    message:
      "Энэ жил чамд амаргүй байсныг мэднэ. Шантрах үе олон байсан ч чи эхэлсэн ажлаа орхиогүй.\n\nЖилийн өмнө хэцүү санагддаг байсан зүйлээ одоо яаж хийдгээ бодоод үз дээ. Чи ихийг сурчээ.",
    wish: "Ирэх жил сэтгэлд чинь амар амгалан, замд чинь олон сайхан боломж тохиох болтугай.",
  },
  {
    id: "love",
    name: "Хайр",
    title: "Энэ жилийн хамгийн сайхан зүйл бол чи.",
    message:
      "Энэ жилийн хамгийн нандин дурсамжуудын минь ихэнх нь чамтай холбоотой. Чамтай хамт байхад жирийн өдөр ч онцгой санагддаг.\n\nЧамтай учирсандаа үнэхээр баяртай байна. Хамтдаа өглөөний цайгаа уухдаа хүртэл би аз жаргалтай байдаг.",
    wish: "Шинэ онд хоёулаа мөрөөдөж байсан аялалдаа гаръя.",
  },
  {
    id: "reflection",
    name: "Оны дурсамж",
    title: "Дурсамж дүүрэн нэгэн жил.",
    message: `${YEAR} он гэнэтийн мөчүүд, сургамж, шинэ эхлэлээр дүүрэн байлаа. Энэ бүхний дунд чи миний амьдралын нэг хэсэг байсанд баяртай байна.\n\nЭнэ жилийг мартагдашгүй болгосонд баярлалаа.`,
    wish: "Шинэ он чинь шинэ эхлэл, зориг хүч, сайхан дурсамжаар дүүрэн байх болтугай.",
  },
  {
    id: "mentor",
    name: "Багшдаа",
    title: "Эрхэм багшдаа шинэ оны мэнд хүргэе!",
    message: "Асуулт асуухаас санаа зовдог байхад минь та яаруулалгүй сонсож, өөрийнхөөрөө бодох урам өгсөн билээ.\n\nТанаас сурсан зүйлээ бусдад тайлбарлах бүрдээ тэр үеийг дурсдаг. Надад итгэж байсанд тань баярлалаа.",
    wish: "Танд эрүүл энх, гэр бүлд тань аз жаргал хүсье. Ирэх онд шавь нарынхаа амжилтаар бахархах мөч олон байг!",
  },
  { id: "blank", name: "Хоосон хуудас", title: "", message: "", wish: "" },
];

export const initialLetter: Letter = {
  to: "",
  from: "",
  theme: "midnight",
  title: templates[0].title,
  message: templates[0].message,
  wish: templates[0].wish,
};

export const limits: Record<TextField, number> = {
  to: 60,
  from: 60,
  title: 150,
  message: 10000,
  wish: 500,
};

/**
 * Size caps for link tokens, derived from the field limits so they never drift apart.
 * Worst case per UTF-16 code unit in JSON: 6 bytes (control chars escape to \uXXXX);
 * +1 KiB covers keys, quotes, theme and version.
 */
const MAX_JSON_BYTES =
  Object.values(limits).reduce((sum, n) => sum + n, 0) * 6 + 1024;
const base64Length = (bytes: number) => Math.ceil((bytes * 4) / 3);
export const MAX_LETTER_TOKEN = base64Length(MAX_JSON_BYTES);
const MAX_CIPHERTEXT = MAX_JSON_BYTES + 16; // + AES-GCM tag
export const MAX_SEALED_TOKEN = base64Length(MAX_CIPHERTEXT) + 64; // + version, salt, IV, dots

export function normalizeLetter(input: unknown): Letter {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid letter");
  const source = input as Record<string, unknown>;
  const result = {} as Letter;
  for (const [key, max] of Object.entries(limits) as [TextField, number][]) {
    const value = source[key];
    if (typeof value !== "string") throw new Error("Invalid letter field");
    result[key] = value.slice(0, max);
  }
  result.theme = resolveThemeId(source.theme);
  return result;
}

const toBase64Url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

/* ── V1: unprotected link (encoded, not encrypted) ─────────────────────── */

export function encodeLetter(letter: Letter): string {
  return toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({ v: 1, ...normalizeLetter(letter) }),
    ),
  );
}

export function decodeLetter(token: string): Letter {
  if (
    typeof token !== "string" ||
    token.length > MAX_LETTER_TOKEN ||
    !/^[\w-]+$/.test(token)
  )
    throw new Error("Invalid link");
  const raw = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
  const data = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(raw, (c) => c.charCodeAt(0)),
    ),
  );
  if (data?.v !== 1) throw new Error("Unsupported letter version");
  return normalizeLetter(data);
}

export function makeShareUrl(location: string, letter: Letter): string {
  const url = new URL(location);
  url.search = "";
  url.hash = "letter=" + encodeLetter(letter);
  return url.href;
}

/* ── V2: password-sealed link. Fixed, versioned KDF params; salt & IV public. ── */

export const iterations = 600_000;
const aad = new TextEncoder().encode("letterly:sealed:v2");

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  if (
    typeof value !== "string" ||
    !value.length ||
    value.length > MAX_SEALED_TOKEN ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  )
    throw new Error("Invalid sealed letter");
  const bytes = Uint8Array.from(
    atob(value.replace(/-/g, "+").replace(/_/g, "/")),
    (c) => c.charCodeAt(0),
  );
  if (toBase64Url(bytes) !== value) throw new Error("Invalid encoding");
  return bytes;
}

function webCrypto(): Crypto {
  if (!globalThis.crypto?.subtle)
    throw new Error("Encryption requires HTTPS or localhost.");
  return globalThis.crypto;
}

async function deriveKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  usage: KeyUsage,
): Promise<CryptoKey> {
  if (typeof password !== "string" || !password.length || password.length > 256)
    throw new Error("Invalid password");
  const subtle = webCrypto().subtle;
  const material = await subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

export function parseSealed(token: string) {
  if (typeof token !== "string" || token.length > MAX_SEALED_TOKEN)
    throw new Error("Invalid sealed letter");
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "2")
    throw new Error("Unsupported sealed letter");
  const [salt, iv, ciphertext] = parts.slice(1).map(fromBase64Url);
  if (
    salt.length !== 16 ||
    iv.length !== 12 ||
    ciphertext.length < 17 ||
    ciphertext.length > MAX_CIPHERTEXT
  )
    throw new Error("Invalid sealed letter");
  return { salt, iv, ciphertext };
}

export const MIN_PASSWORD = 12;

export async function sealLetter(
  letter: Letter,
  password: string,
): Promise<string> {
  if (
    typeof password !== "string" ||
    password.length < MIN_PASSWORD ||
    password.length > 256
  )
    throw new Error(`Use a passphrase of at least ${MIN_PASSWORD} characters.`);
  const crypto = webCrypto();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, "encrypt");
  const plain = new TextEncoder().encode(
    JSON.stringify(normalizeLetter(letter)),
  );
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    plain,
  );
  return [
    "2",
    toBase64Url(salt),
    toBase64Url(iv),
    toBase64Url(new Uint8Array(encrypted)),
  ].join(".");
}

export async function openSealed(
  token: string,
  password: string,
): Promise<Letter> {
  const { salt, iv, ciphertext } = parseSealed(token);
  const key = await deriveKey(password, salt, "decrypt");
  const plain = await webCrypto().subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    ciphertext,
  );
  return normalizeLetter(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plain)),
  );
}

export async function makeSealedUrl(
  location: string,
  letter: Letter,
  password: string,
): Promise<string> {
  const url = new URL(location);
  url.search = "";
  url.hash = "sealed=" + (await sealLetter(letter, password));
  return url.href;
}

export function sealedUrlFromToken(location: string, token: string): string {
  const url = new URL(location);
  url.search = "";
  url.hash = "sealed=" + token;
  return url.href;
}

/* ── V3: key-sealed, for short links. A random AES-128 key travels only in the
   URL fragment (never sent to a server); the server stores just "3.<iv>.<ciphertext>". ── */

const keyedAad = new TextEncoder().encode("letterly:keyed:v3");

async function importRawKey(raw: Uint8Array<ArrayBuffer>, usage: KeyUsage): Promise<CryptoKey> {
  if (raw.length !== 16) throw new Error("Invalid key");
  return webCrypto().subtle.importKey("raw", raw, "AES-GCM", false, [usage]);
}

export async function sealWithKey(letter: Letter): Promise<{ token: string; key: string }> {
  const crypto = webCrypto();
  const raw = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: keyedAad, tagLength: 128 },
    await importRawKey(raw, "encrypt"),
    new TextEncoder().encode(JSON.stringify(normalizeLetter(letter))),
  );
  return {
    token: ["3", toBase64Url(iv), toBase64Url(new Uint8Array(encrypted))].join("."),
    key: toBase64Url(raw),
  };
}

export function parseKeyed(token: string) {
  if (typeof token !== "string" || token.length > MAX_SEALED_TOKEN)
    throw new Error("Invalid keyed letter");
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "3")
    throw new Error("Unsupported keyed letter");
  const [iv, ciphertext] = parts.slice(1).map(fromBase64Url);
  if (iv.length !== 12 || ciphertext.length < 17 || ciphertext.length > MAX_CIPHERTEXT)
    throw new Error("Invalid keyed letter");
  return { iv, ciphertext };
}

export async function openWithKey(token: string, key: string): Promise<Letter> {
  const { iv, ciphertext } = parseKeyed(token);
  const plain = await webCrypto().subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: keyedAad, tagLength: 128 },
    await importRawKey(fromBase64Url(key), "decrypt"),
    ciphertext,
  );
  return normalizeLetter(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plain)),
  );
}

/** What a short link may store: a password-sealed (v2) or key-sealed (v3) token. */
export function isStorableToken(token: unknown): token is string {
  if (typeof token !== "string") return false;
  try {
    if (token.startsWith("2.")) parseSealed(token);
    else parseKeyed(token);
    return true;
  } catch {
    return false;
  }
}
