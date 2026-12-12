import { describe, expect, it } from "vitest";
import {
  decodeLetter,
  MAX_LETTER_TOKEN,
  encodeLetter,
  initialLetter,
  limits,
  makeSealedUrl,
  makeShareUrl,
  normalizeLetter,
  openSealed,
  parseSealed,
  sealLetter,
} from "./letter";

const pass = "violet river moonstone";

describe("unprotected links (v1)", () => {
  it("round-trips Mongolian and Unicode", () => {
    const letter = { ...initialLetter, to: "Болор", from: "Найз", message: "2026 онд баярлалаа.\nАмжилт хүсье! ✦" };
    expect(decodeLetter(encodeLetter(letter))).toEqual(normalizeLetter(letter));
  });

  it("puts the letter in an isolated fragment", () => {
    const url = new URL(makeShareUrl("https://example.com/?old=1#abc", initialLetter));
    expect(url.search).toBe("");
    expect(url.hash.startsWith("#letter=")).toBe(true);
    expect(decodeLetter(url.hash.slice(8))).toEqual(normalizeLetter(initialLetter));
  });

  it("rejects bad tokens", () => {
    for (const value of ["!@#", "a", "e30", "a".repeat(MAX_LETTER_TOKEN + 1)])
      expect(() => decodeLetter(value)).toThrow();
  });
});

describe("normalizeLetter", () => {
  it("falls back to the default theme and truncates oversized strings", () => {
    const data = normalizeLetter({ ...initialLetter, theme: "bad", message: "a".repeat(limits.message + 500) });
    expect(data.theme).toBe("midnight");
    expect(data.message.length).toBe(limits.message);
  });

  it("maps v3 theme ids so old links still open", () => {
    expect(normalizeLetter({ ...initialLetter, theme: "rose" }).theme).toBe("crimson");
    expect(normalizeLetter({ ...initialLetter, theme: "sage" }).theme).toBe("pine");
    expect(normalizeLetter({ ...initialLetter, theme: "gold" }).theme).toBe("champagne");
    expect(normalizeLetter({ ...initialLetter, theme: "midnight" }).theme).toBe("midnight");
  });

  it("rejects missing fields", () => {
    expect(() => normalizeLetter({ to: "a" })).toThrow();
  });
});

describe("sealed links (v2)", () => {
  it("round-trips a protected Unicode letter without leaking secrets", async () => {
    const letter = { ...initialLetter, to: "Монгол", message: "Сэтгэлийн захиа" };
    const url = new URL(await makeSealedUrl("https://example.com/?old=1", letter, pass));
    expect(url.search).toBe("");
    expect(url.hash.startsWith("#sealed=2.")).toBe(true);
    expect(url.href).not.toContain(pass);
    expect(url.href).not.toContain(encodeLetter(letter));
    expect(await openSealed(url.hash.slice(8), pass)).toEqual(normalizeLetter(letter));
  });

  it("fails on wrong password and tampered ciphertext", async () => {
    const token = await sealLetter(initialLetter, pass);
    await expect(openSealed(token, "incorrect password")).rejects.toThrow();
    const parts = token.split(".");
    parts[3] = (parts[3][0] === "A" ? "B" : "A") + parts[3].slice(1);
    await expect(openSealed(parts.join("."), pass)).rejects.toThrow();
  });

  it("uses fresh salts and IVs for identical letters", async () => {
    const a = parseSealed(await sealLetter(initialLetter, pass));
    const b = parseSealed(await sealLetter(initialLetter, pass));
    expect(a.salt).not.toEqual(b.salt);
    expect(a.iv).not.toEqual(b.iv);
  });

  it("rejects invalid tokens and short passwords", async () => {
    expect(() => parseSealed("2.a.a.a")).toThrow();
    expect(() => parseSealed("3.a.a.a")).toThrow();
    await expect(sealLetter(initialLetter, "123456")).rejects.toThrow();
  });
});

describe("max-length letters", () => {
  const longest = {
    ...initialLetter,
    to: "Ө".repeat(limits.to),
    from: "Ү".repeat(limits.from),
    title: "Ш".repeat(limits.title),
    message: "Шинэ онд😀\n\"".repeat(Math.ceil(limits.message / 11)).slice(0, limits.message),
    wish: "Ж".repeat(limits.wish),
  };

  it("round-trips an unprotected link at every field's limit", () => {
    expect(decodeLetter(encodeLetter(longest))).toEqual(normalizeLetter(longest));
  });

  it("round-trips a sealed link at every field's limit", async () => {
    const url = new URL(await makeSealedUrl("https://example.com/", longest, pass));
    expect(await openSealed(url.hash.slice(8), pass)).toEqual(normalizeLetter(longest));
  });
});
