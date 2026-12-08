/**
 * Memorable passphrase generator (English words, easy to type on any keyboard). Words are picked with crypto.getRandomValues
 * and rejection sampling (no modulo bias). Entropy is reported so the UI can show it.
 */
const words = Array.from(
  new Set(
    `amber anchor apple arrow aspen autumn bamboo basil beacon berry birch blanket bloom breeze bridge
bright brook butter cabin candle canyon carrot cedar cherry chime cloud clover coffee comet copper
coral cotton crystal daisy dawn delta desert dolphin dream drift eagle ember falcon feather fern
festival field forest fox frost galaxy garden gentle ginger glacier glow golden granite harbor
harvest hazel honey horizon island ivory jasmine jungle kettle kite lantern lavender lemon lily
lotus lucky maple meadow melody mint mirror moon morning mountain nectar noble ocean olive orange
orchid otter panda pearl pepper pine planet plum pocket polar pumpkin quiet rain raven river robin
rocket rose ruby saffron salmon sandal shadow silver sky snow spark spring star stone storm sugar
summer sunny swift thunder tiger timber tulip valley velvet violet walnut willow winter wonder
yellow zephyr`
      .split(/\s+/)
      .filter(Boolean),
  ),
);

function randomIndex(max: number): number {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

export const PASSPHRASE_WORDS = 5;

export function generatePassphrase(count = PASSPHRASE_WORDS): string {
  const picked = Array.from({ length: count }, () => words[randomIndex(words.length)]);
  return `${picked.join("-")}-${10 + randomIndex(90)}`;
}

export const passphraseEntropyBits = (count = PASSPHRASE_WORDS) =>
  Math.floor(count * Math.log2(words.length) + Math.log2(90));

export type Strength = 0 | 1 | 2 | 3 | 4;

/** Rough, length-led estimate. It is a nudge, not a guarantee. */
export function passwordStrength(password: string): Strength {
  if (password.length < 12) return 0;
  let score = 1;
  if (password.length >= 16) score++;
  if (password.length >= 22) score++;
  const groups = password.split(/[\s\-_.]+/).filter((w) => w.length >= 2).length;
  const classes = [/[a-zа-яөү]/, /[A-ZА-ЯӨҮ]/, /\d/, /[^\p{L}\d]/u].filter((r) => r.test(password)).length;
  if (groups >= 4 || classes >= 3) score++;
  return Math.min(score, 4) as Strength;
}

export const strengthLabels = ["Хэт богино", "Сул", "Дунд", "Сайн", "Маш сайн"] as const;
