export const themes = [
  { id: "rose", name: "Ягаан туяа", color: "#e9b7b1" },
  { id: "sage", name: "Ногоон аяс", color: "#aebfab" },
  { id: "midnight", name: "Шөнийн тэнгэр", color: "#343e5c" },
  { id: "gold", name: "Алтан мөч", color: "#e8c58b" },
];
export const templates = [
  {
    id: "gratitude",
    name: "Талархал",
    title: "Чи энэ жилийг минь гэрэлтүүлсэн.",
    message:
      "2026 оны минь нэг хэсэг байсанд баярлалаа. Хамтдаа инээсэн, ярилцсан, заримдаа зүгээр л дэргэд байсан тэр жижигхэн мөчүүд надад их үнэ цэнтэй байлаа.\n\nЧиний оршихуй хэн нэгэнд ямар их утга учиртайг битгий мартаарай.",
    wish: "2027 онд чиний бусдад өгдөг тэр сайхан сэтгэл өөрт чинь эргэн ирээсэй.",
  },
  {
    id: "encourage",
    name: "Урам зориг",
    title: "Чи ямар хол ирснээ нэг хараарай.",
    message:
      "Энэ жил үргэлж амар байгаагүйг мэднэ. Гэсэн ч чи хэцүү өдрүүдэд хүртэл урагшилсаар байсан.\n\nХийсэн жижиг алхам бүрээ үнэлээрэй. Чамаар бахархаж байна.",
    wish: "Ирэх жил сэтгэлд чинь амар амгалан, замд чинь олон сайхан боломж авчраасай.",
  },
  {
    id: "love",
    name: "Хайрын үг",
    title: "Энэ жилийн хамгийн сайхан зүйлсийн нэг нь чи.",
    message:
      "Энэ жилийн хамгийн нандин дурсамжуудын минь олонх нь чамтай холбоотой. Хамт байхдаа энгийн өдрүүд хүртэл онцгой санагддаг байсан.\n\nБидний зам огтлолцсонд талархаж байна. Цаашдаа ч олон сайхан дурсамж бүтээхийг хүсэж байна.",
    wish: "Ирэх жил хамтдаа илүү олон нандин мөчийг бүтээе.",
  },
  {
    id: "reflection",
    name: "Оны дурсамж",
    title: "Дурсамж дүүрэн нэгэн жил.",
    message:
      "2026 он гэнэтийн мөчүүд, сургамж, шинэ эхлэлүүдээр дүүрэн байлаа. Энэ бүхний дунд чи миний амьдралын нэг хэсэг байсанд баяртай байна.\n\nЭнэ жилийг дурсах үнэ цэнтэй болгосонд баярлалаа.",
    wish: "Шинэ он шинэ эхлэл, зориг, сайхан дурсамжаар дүүрэн байг.",
  },
];
export const initialLetter = {
  to: "",
  from: "",
  theme: "rose",
  title: templates[0].title,
  message: templates[0].message,
  wish: templates[0].wish,
};
export const limits = { to: 60, from: 60, title: 150, message: 5000, wish: 500 };
export function normalizeLetter(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Invalid letter");
  const result = {};
  for (const [key, max] of Object.entries(limits)) {
    if (typeof input[key] !== "string") throw new Error("Invalid letter field");
    result[key] = input[key].slice(0, max);
  }
  result.theme = themes.some((t) => t.id === input.theme)
    ? input.theme
    : "rose";
  return result;
}
export function encodeLetter(letter) {
  const bytes = new TextEncoder().encode(
    JSON.stringify({ v: 1, ...normalizeLetter(letter) }),
  );
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
export function decodeLetter(token) {
  if (
    typeof token !== "string" ||
    token.length > 12000 ||
    !/^[\w-]+$/.test(token)
  )
    throw new Error("Invalid link");
  const raw = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
  const data = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(raw, (c) => c.charCodeAt(0)),
    ),
  );
  if (data.v !== 1) throw new Error("Unsupported letter version");
  return normalizeLetter(data);
}
export function makeShareUrl(location, letter) {
  const url = new URL(location);
  url.search = "";
  url.hash = "letter=" + encodeLetter(letter);
  return url.href;
}

// Version 2: fixed, versioned KDF parameters; salt and nonce are public.
export const iterations = 600000;
const to64 = (bytes) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
function from64(value) {
  if (
    typeof value !== "string" ||
    !value.length ||
    value.length > 16000 ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  )
    throw new Error("Invalid sealed letter");
  const bytes = Uint8Array.from(
    atob(value.replace(/-/g, "+").replace(/_/g, "/")),
    (c) => c.charCodeAt(0),
  );
  if (to64(bytes) !== value) throw new Error("Invalid encoding");
  return bytes;
}
function webCrypto() {
  if (!globalThis.crypto?.subtle)
    throw new Error("Encryption requires HTTPS or localhost.");
  return globalThis.crypto;
}
async function derive(password, salt, usage) {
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
const aad = new TextEncoder().encode("letterly:sealed:v2");
export function parseSealed(token) {
  if (typeof token !== "string" || token.length > 16000)
    throw new Error("Invalid sealed letter");
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "2")
    throw new Error("Unsupported sealed letter");
  const [salt, iv, ciphertext] = parts.slice(1).map(from64);
  if (
    salt.length !== 16 ||
    iv.length !== 12 ||
    ciphertext.length < 17 ||
    ciphertext.length > 10000
  )
    throw new Error("Invalid sealed letter");
  return { salt, iv, ciphertext };
}
export async function sealLetter(letter, password) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 256
  )
    throw new Error("Use a passphrase of at least 12 characters.");
  const crypto = webCrypto(),
    salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(password, salt, "encrypt");
  const plain = new TextEncoder().encode(
    JSON.stringify(normalizeLetter(letter)),
  );
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    plain,
  );
  return ["2", to64(salt), to64(iv), to64(new Uint8Array(encrypted))].join(".");
}
export async function openSealed(token, password) {
  const { salt, iv, ciphertext } = parseSealed(token);
  const key = await derive(password, salt, "decrypt");
  const plain = await webCrypto().subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    ciphertext,
  );
  return normalizeLetter(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plain)),
  );
}
export async function makeSealedUrl(location, letter, password) {
  const url = new URL(location);
  url.search = "";
  url.hash = "sealed=" + (await sealLetter(letter, password));
  return url.href;
}
