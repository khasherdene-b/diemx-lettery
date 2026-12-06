# Letterly — Сэтгэлийн захиа (V3)

2026 оны дурсамж, талархал, урам зориг, хайрын захиаг бичиж, шифрлэсэн холбоосоор бусдад илгээх Монгол хэлтэй веб.

## Ажиллуулах

Node.js 20.9 буюу түүнээс дээш хувилбар шаардлагатай.

```bash
npm install
npm run dev
npm test
npm run build
```

http://localhost:3000 хаягаар нээнэ. Бусдад илгээхийн өмнө HTTPS домэйнд байршуулна.

## Stack

Next.js 16 App Router, React 19, Tailwind CSS 4, PostCSS, Motion, Lucide, shadcn/ui-ийн бүтэцтэй локал Button/Input/Textarea, Radix Slot, CVA, clsx, tailwind-merge. `components.json` болон `@/` alias тохируулсан.

## UI компонентын эх сурвалж ба хэрэгжүүлэлт

- `components/ui/`: shadcn/ui загварт нийцүүлэн бичсэн локал компонентууд. https://ui.shadcn.com/docs
- `components/kokonutui/slide-text-button.jsx`: Kokonut UI Slide Text Button-ий санаанд суурилсан локал хэрэгжүүлэлт. https://kokonutui.com/docs/buttons/slide-text-button
- `components/aceternity/spotlight.jsx`: Aceternity UI Spotlight эффектийг дулаан өнгийн дэвсгэрт тохируулан бие даан хэрэгжүүлсэн. https://ui.aceternity.com/components/spotlight
- `components/magicui/blur-fade.jsx`: Magic UI Blur Fade эффектийг Motion ашиглан бие даан хэрэгжүүлсэн. https://magicui.design/docs/components/blur-fade
- `components/community/shine-button.jsx`: 21st.dev-ийн shiny button загваруудаас санаа авч бичсэн компонент. https://21st.dev/community/components/explore/shadcn-button-component-react

Эдгээр нь registry-ээс шууд татсан upstream эх код биш. Энэ орчин npm болон UI registry-д холбогдож чадаагүй тул локал хувилбаруудыг ашиглав. Хэрэв албан ёсны registry компонентуудаар солих бол тус бүрийн баримт бичгийн CLI командыг ашиглан тусдаа branch дээр суулгаж, import, props болон CSS-ийг тааруулна. Жишээ: `npx shadcn@latest add @magicui/blur-fade` (registry namespace шаардлагатай байж болно), `npx shadcn@latest add https://kokonutui.com/r/slide-text-button.json`.

## Нууцлал

Анхдагчаар нууц үгтэй. Захиа бүх талбараараа AES-256-GCM алгоритмаар шифрлэгдэнэ. PBKDF2-HMAC-SHA256 (600,000 давталт), 16 байтын random salt, 12 байтын random IV, 128 битийн tag, version-specific AAD ашиглана. `#sealed=2.<salt>.<iv>.<ciphertext>` холбоосын fragment-д шифрлэсэн өгөгдөл хадгалагдана. Fragment ердийн HTTP хүсэлтэд сервер рүү дамжихгүй.

Нууц үгийг холбоосоос тусад нь өгнө. Хэрэглэгчийн нууц үгийг зориудаар хадгалахгүй. Database, бүртгэл, серверт захиа хадгалах API байхгүй. Нооргийг хадгалах сонголтыг идэвхжүүлбэл LocalStorage-д шифрлэлгүй хадгална; өмнө хадгалсан V1/V2 нооргийн тохиргоог үргэлжлүүлнэ. V1 болон V2 холбоосууд ажиллана. Хамгаалалтгүй холбоосыг хүсвэл сонгож болно: түүнийг холбоостой хүн бүр уншина.

Холбоос устгах, хугацаа тогтоох, нууц үг сэргээх, уншсан эсэхийг хянах боломжгүй. Сул нууц үгийг offline brute-force аргаар таах эрсдэлтэй. Browser history, чат, clipboard-д холбоос үлдэж болно. Хортой extension, төхөөрөмж эсвэл сайтын код захианы эх текстэд хандах боломжтой. Бие даасан security audit хийгдээгүй.

## Баталгаажуулалт

Node.js unit test 9/9 амжилттай. JSX/JS синтаксийг TypeScript parser-аар шалгасан. Энэ орчин npm registry-д холбогдох боломжгүй тул dependency installation, Tailwind compilation, Next.js production build, browser rendering шалгагдаагүй. Deploy хийгээгүй.
# diemx-lettery
