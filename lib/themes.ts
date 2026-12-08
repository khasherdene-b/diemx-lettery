/** Letter themes. CSS variables for each id live in app/globals.css. */
export const themes = [
  {
    id: "midnight",
    name: "Шөнийн тэнгэр",
    description: "Гүн хөх, алтан од",
    motif: "star",
    swatch: ["#0d1636", "#253a78", "#f2c56b"],
  },
  {
    id: "snow",
    name: "Цасан өглөө",
    description: "Цайвар, цэлмэг",
    motif: "snowflake",
    swatch: ["#e9f1fb", "#b9cfee", "#3d6fd1"],
  },
  {
    id: "pine",
    name: "Гацуур",
    description: "Ногоон, улаан чимэгтэй",
    motif: "tree",
    swatch: ["#0b2a1f", "#1f5139", "#e2543f"],
  },
  {
    id: "champagne",
    name: "Шампан",
    description: "Дулаан, алтлаг",
    motif: "glass",
    swatch: ["#22180f", "#5c4124", "#f0cf8f"],
  },
  {
    id: "crimson",
    name: "Улаан бэлэг",
    description: "Баярын улаан",
    motif: "gift",
    swatch: ["#3d0812", "#8b1b2c", "#ffd59b"],
  },
  {
    id: "aurora",
    name: "Туйлын туяа",
    description: "Хөх ногоон туяа",
    motif: "sparkles",
    swatch: ["#0a1430", "#1d4363", "#7ff0d1"],
  },
] as const;

export type Theme = (typeof themes)[number];
export type ThemeId = Theme["id"];
export type ThemeMotif = Theme["motif"];

export const defaultThemeId: ThemeId = "midnight";

/** Theme ids from v3 links, mapped so old letters still open with a matching mood. */
const legacyThemes: Record<string, ThemeId> = {
  rose: "crimson",
  sage: "pine",
  gold: "champagne",
};

export function resolveThemeId(value: unknown): ThemeId {
  if (typeof value !== "string") return defaultThemeId;
  if (themes.some((t) => t.id === value)) return value as ThemeId;
  return legacyThemes[value] ?? defaultThemeId;
}

export function getTheme(id: ThemeId): Theme {
  return themes.find((t) => t.id === id) ?? themes[0];
}
