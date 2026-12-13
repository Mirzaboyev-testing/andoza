# ANDOZA — dizayndan daromadgacha

Fashion dizaynerlarni ularga muhtoj odamlar va kompaniyalar bilan bog‘laydigan platformaning hakaton MVP’si.

**Jonli demo:** https://mirzaboyev-testing.github.io/andoza/
**Qo‘llanma (konsepsiya):** https://mirzaboyev-testing.github.io/andoza/qollanma.html

## Ikki rol

| Rol | Kim | Nima qiladi |
|---|---|---|
| **Dizayner** | Fashion dizayner, konstruktor, texnik, print, 3D dizayner, stilist, kashtachi | Jarayon kartasi bilan portfolio, mos brieflarga taklif, bosqichma-bosqich topshirish va to‘lov olish, andoza va print sotish, karyera darajalari |
| **Buyurtmachi** | Fabrika, brend, onlayn do‘kon yoki shaxsiy mijoz (masalan, to‘y libosi kerak bo‘lgan odam) | Bir jumlada brief yozish (AI to‘ldiradi), mos dizaynerlarni foiz bilan ko‘rish, tanlash, pulni escrow’ga qo‘yish, bosqichlarni qabul qilish, sharh qoldirish |

Kirish sahifasida rol tanlanadi: «Men dizaynerman» yoki «Menga dizayner kerak». Tayyor personalar: Dilnoza, Madina, Zarina (dizaynerlar), Bahor Tekstil, Oydin Atelier, Shahlo Olimova (buyurtmachilar). Parol kerak emas, o‘z hisobingizni ham ochish mumkin.

## Demo ssenariysi (3 daqiqa)

1. **Bahor Tekstil** sifatida kiring → «Yangi brief» → misol jumla → «AI bilan to‘ldirish». Maydonlar to‘ladi, o‘ngda mos dizaynerlar chiqadi → e’lon qiling.
2. «Yozgi ayollar ko‘ylagi · 500 dona» briefi → takliflar moslik bo‘yicha saralangan → Dilnoza’ni «Tanlash» → pul escrow’ga tushadi.
3. Profil menyusi → «Boshqa rolga o‘tish» → **Dilnoza Karimova** → Shartnoma → «Topshirish» (istalgan rasm yoki PDF) → fayl SHA-256 bilan muhrlanadi.
4. Yana Bahor Tekstil → «Qabul qilish va to‘lash» → santimetr lentasida 30% to‘landi.
5. Dilnoza profili → jarayon kartasi → «Muhrni tekshirish».
6. Do‘kon → litsenziya tanlab sotib olish. Karyera → mahorat sinovi → pasportga yangi belgi.

Qayta ko‘rsatish uchun: profil menyusi → «Demo ma’lumotlarini tiklash».

## Qanday ishlaydi

GitHub Pages faqat statik fayllarni beradi, shuning uchun bu versiya **to‘liq brauzerda** ishlaydi:

- Ma’lumotlar brauzerning `localStorage` xotirasida saqlanadi. Har bir tashrif buyuruvchi o‘z demo nusxasini oladi.
- Yuklangan rasmlar brauzerda kichraytirilib saqlanadi. Mualliflik muhri asl faylning SHA-256 xeshi.
- AI brief tahlili offline o‘zbekcha parser bilan ishlaydi (brauzerda API kalit saqlab bo‘lmaydi).

To‘liq server versiyasi (Next.js server funksiyalari, JSON baza, Claude API bilan brief tahlili) **`server-version`** branch’ida saqlangan. Uni Vercel kabi Node hostingga chiqarish mumkin.

## Lokal ishga tushirish

```bash
npm install
```

```bash
npm run dev
```

Statik build (`out/` papka):

```bash
npm run build
```

`main` branch’ga har push’da `.github/workflows/pages.yml` saytni avtomatik qayta chiqaradi.

## Tuzilma

| Papka | Nima bor |
|---|---|
| `app/(app)/` | Kirgandan keyingi sahifalar: dashboard, designers, portfolio, briefs, contracts, shop, jobs |
| `app/login`, `app/page.tsx` | Rol tanlab kirish, ochiq landing sahifa |
| `lib/types.ts` | Barcha ma’lumot turlari |
| `lib/db.ts`, `lib/seed.ts` | Brauzer bazasi va demo ma’lumotlar |
| `lib/match.ts` | Moslik formulasi: 40% ko‘nikma, 25% uslub, 20% reyting, 15% tajriba |
| `lib/ai/` | O‘zbekcha brief parser |
| `lib/actions/` | Amallar (har modulga alohida fayl) |
| `components/ui`, `components/art` | Dizayn tizimi: tugmalar, moslik halqasi, santimetr lentasi, mato «rasm»lari |
| `docs/` | Agentlarga ish taqsimoti va statik versiyaga o‘tkazish yo‘riqnomasi |

Texnologiyalar: Next.js 16 (static export), React 19, Tailwind CSS 4, TypeScript. Shriftlar loyiha ichida (Bodoni Moda, Instrument Sans, IBM Plex Mono).

## Hozircha demo rejimida

- To‘lov haqiqiy emas: balans va escrow demo pul bilan (keyin Payme / Click).
- Kirish parolsiz, persona yoki ism bilan.
- Mahorat sinovi topshirilganda belgi darhol beriladi.
