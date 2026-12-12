/**
 * Open Graph cards (1200×630), drawn with next/og at build time.
 * Fonts are bundled TTFs that include Mongolian Ө/Ү (assets/fonts, OFL).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const NIGHT = "#0f1330";
const MANDARIN = "#f28a1e";
const SNOW = "#f5f6fb";
const PAPER = "#fbf6ea";
const INK = "#1e2340";

async function fonts() {
  const load = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
  const [onest, lora, golos] = await Promise.all([
    load("Onest-ExtraBold.ttf"),
    load("Lora-MediumItalic.ttf"),
    load("GolosText-Medium.ttf"),
  ]);
  return [
    { name: "Onest", data: onest, weight: 800 as const, style: "normal" as const },
    { name: "Lora", data: lora, weight: 500 as const, style: "italic" as const },
    { name: "Golos", data: golos, weight: 500 as const, style: "normal" as const },
  ];
}

/** Fixed, hand-placed stars so every build draws the same sky. */
const stars = [
  [70, 60, 3], [190, 140, 2], [330, 48, 2], [560, 90, 3], [640, 30, 2], [760, 150, 2], [880, 60, 3],
  [1010, 120, 2], [1130, 40, 3], [1150, 200, 2], [40, 300, 2], [120, 520, 3], [300, 590, 2],
  [520, 560, 2], [700, 600, 3], [960, 580, 2], [1100, 520, 3], [1170, 400, 2], [600, 260, 2],
];

function Sky({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: NIGHT,
        backgroundImage: `radial-gradient(circle at 88% 8%, rgba(242,138,30,0.45), transparent 42%), radial-gradient(circle at 8% 100%, rgba(91,79,224,0.5), transparent 45%)`,
        color: SNOW,
        fontFamily: "Golos",
      }}
    >
      {stars.map(([x, y, r], i) => (
        <div
          key={i}
          style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: r, background: "rgba(255,255,255,0.75)" }}
        />
      ))}
      {children}
    </div>
  );
}

function Envelope({ width, tilt = -6 }: { width: number; tilt?: number }) {
  const height = Math.round(width * 0.64);
  return (
    <div style={{ display: "flex", transform: `rotate(${tilt}deg)`, boxShadow: "0 40px 80px -20px rgba(0,0,0,0.65)", borderRadius: 18 }}>
      <svg width={width} height={height} viewBox="0 0 320 205">
        <rect x="0" y="0" width="320" height="205" rx="16" fill={PAPER} />
        <path d="M0 205 L160 104 L320 205 Z" fill="#efe4cc" />
        <path d="M0 0 L160 120 L320 0 Z" fill="#f4ead4" stroke="#e2d3b3" strokeWidth="2" />
        <circle cx="160" cy="118" r="30" fill="#b65d06" />
        <circle cx="160" cy="114" r="30" fill={MANDARIN} />
        <path d="M160 128 C 146 118 142 108 150 102 C 155 98 160 102 160 106 C 160 102 165 98 170 102 C 178 108 174 118 160 128 Z" fill={NIGHT} />
      </svg>
    </div>
  );
}

function Brand() {
  return (
    <div style={{ display: "flex", fontFamily: "Onest", fontSize: 30, letterSpacing: -0.5 }}>
      <span>diemx</span>
      <span style={{ color: MANDARIN }}>-</span>
      <span>lettery</span>
    </div>
  );
}

/** The site card: the hero's promise next to a sealed envelope. */
export async function siteCard() {
  return new ImageResponse(
    (
      <Sky>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 0 60px 76px", width: 780 }}>
          <Brand />
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Onest", lineHeight: 1.05, letterSpacing: -2 }}>
            <div style={{ display: "flex" }}>
              <div
                style={{
                  display: "flex",
                  background: MANDARIN,
                  color: NIGHT,
                  fontSize: 64,
                  padding: "4px 26px 12px",
                  borderRadius: 24,
                  transform: "rotate(-2deg)",
                  boxShadow: "0 7px 0 0 #b65d06",
                  marginBottom: 22,
                }}
              >
                Хайртдаа
              </div>
            </div>
            <div style={{ fontSize: 68 }}>хэлж амжаагүй үгээ</div>
            <div style={{ fontSize: 68 }}>захиа болго</div>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#c0c8e4" }}>
            Шинэ жилийн захиа · бүртгэлгүй, шифрлэгдэнэ
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", paddingRight: 40 }}>
          <Envelope width={360} />
        </div>
      </Sky>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}

/** The card a recipient sees in a chat before opening their letter. Never names anyone. */
export async function letterCard() {
  return new ImageResponse(
    (
      <Sky>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", padding: "40px 60px" }}>
          <Envelope width={330} tilt={-4} />
          <div style={{ display: "flex", marginTop: 52, fontFamily: "Onest", fontSize: 84, letterSpacing: -2.5, lineHeight: 1 }}>
            Чамд <span style={{ color: MANDARIN, margin: "0 22px" }}>захиа</span> ирлээ
          </div>
          <div style={{ display: "flex", marginTop: 22, fontFamily: "Lora", fontStyle: "italic", fontSize: 36, color: "#c0c8e4" }}>
            Шинэ оны мэнд, зөвхөн чамд зориулав.
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, display: "flex", justifyContent: "center", opacity: 0.8 }}>
          <Brand />
        </div>
      </Sky>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}
