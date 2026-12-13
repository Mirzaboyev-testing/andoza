# ANDOZA — dizayndan daromadgacha

Fashion dizaynerlarni kompaniyalar bilan bog‘laydigan platformaning hakaton MVP’si. Dizayner mahoratini jarayon kartasi bilan isbotlaydi, kompaniya bir jumlada brief yozadi va AI uni to‘ldiradi, ish bosqichli to‘lov (escrow) orqali bajariladi, dizayner andoza va printlarini litsenziya bilan sotadi.

## Ishga tushirish

Node.js 20+ kerak (sinovda 24 ishlatilgan).

```bash
npm install
```

```bash
npm run dev
```

Brauzerda http://localhost:3000 ni oching. «Demo’ga kirish» tugmasi personani tanlash sahifasiga olib boradi, parol kerak emas.

Ixtiyoriy: haqiqiy Claude bilan brief tahlili uchun `.env.local` faylga kalit qo‘shing. Kalit bo‘lmasa, o‘zbek tilidagi zaxira parser ishlaydi va demo internet’siz ham to‘liq ishlaydi.

```bash
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env.local
```

## Demo ssenariysi (3 daqiqa)

1. **Bahor Tekstil (demo)** sifatida kiring → «Yangi brief» → misol jumlani tanlang → «AI bilan to‘ldirish». 8 maydon to‘ladi, o‘ng tomonda mos dizaynerlar chiqadi → e’lon qiling.
2. «Yozgi ayollar ko‘ylagi · 500 dona» briefini oching → takliflar moslik foizi bo‘yicha saralangan → Dilnoza’ni «Tanlash» → pul escrow’ga tushadi.
3. Yuqori o‘ngdagi menyudan «Boshqa rolga o‘tish» → **Dilnoza Karimova** → Shartnoma → «Topshirish» (istalgan rasm yoki PDF) → fayl SHA-256 bilan muhrlanadi.
4. Yana Bahor Tekstil → «Qabul qilish va to‘lash» → lentada 30% to‘landi.
5. Dilnoza profili → jarayon kartasi → «Muhrni tekshirish»: faylni tanlang, brauzer xeshni solishtiradi.
6. Do‘kon → andoza sotib olish (litsenziya tanlab). Karyera → mahorat sinovi → pasportga yangi belgi.

Demo’ni qaytadan ko‘rsatish uchun: profil menyusi → «Demo ma’lumotlarini tiklash».

## Tuzilma

| Papka | Nima bor |
|---|---|
| `app/(app)/` | Kirgandan keyingi sahifalar: dashboard, designers, portfolio, briefs, contracts, shop, jobs |
| `app/login`, `app/page.tsx` | Persona tanlash, ochiq landing sahifa |
| `lib/types.ts` | Barcha ma’lumot turlari (modullar orasidagi shartnoma) |
| `lib/db.ts`, `lib/seed.ts` | Lokal JSON baza (`data/db.json`) va demo ma’lumotlar |
| `lib/match.ts` | Moslik formulasi: 40% ko‘nikma, 25% uslub, 20% reyting, 15% tajriba |
| `lib/ai/` | Brief tahlili: Claude (kalit bo‘lsa) va o‘zbekcha zaxira parser |
| `lib/actions/` | Server funksiyalari (har modulga alohida fayl) |
| `components/ui`, `components/art` | Dizayn tizimi: tugmalar, chiplar, moslik halqasi, santimetr lentasi, mato «rasm»lari |
| `docs/AGENTS_PLAN.md` | Modullar qanday bo‘lingani va har bir agent vazifasi |

## Texnologiyalar

Next.js 16 (App Router, Server Functions), React 19, Tailwind CSS 4, TypeScript, Anthropic SDK, zod. Shriftlar loyiha ichida (Bodoni Moda, Instrument Sans, IBM Plex Mono), internet talab qilinmaydi.

Ma’lumotlar `data/db.json` faylida saqlanadi, yuklangan fayllar `data/uploads/` papkada. Keyingi bosqichda `lib/db.ts` ni Supabase bilan almashtirish mumkin, qolgan kod o‘zgarmaydi.

## Hozircha demo rejimida

- To‘lov haqiqiy emas: kompaniya balansi va escrow demo pul bilan ishlaydi (keyin Payme / Click).
- Kirish parolsiz, persona tanlash orqali.
- Mahorat sinovi topshirilganda belgi darhol beriladi (haqiqiy tizimda ekspert tekshiradi).
