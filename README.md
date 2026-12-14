# ANDOZA — dizayndan daromadgacha

Fashion dizaynerlarni ularga muhtoj odamlar va kompaniyalar bilan bog‘laydigan platformaning hakaton MVP’si.

<p>
  <a href="https://mirzaboyev-testing.github.io/andoza/"><img alt="Jonli demo" src="https://img.shields.io/badge/%E2%96%B6%20Jonli%20demo-ochish-2B3990?style=for-the-badge"></a>
  <a href="https://mirzaboyev-testing.github.io/andoza/qollanma.html"><img alt="Qo‘llanma" src="https://img.shields.io/badge/Qo%E2%80%98llanma-konsepsiya-B03069?style=for-the-badge"></a>
  <a href="#lokal-ishga-tushirish"><img alt="Kod" src="https://img.shields.io/badge/Kod-Next.js%2016-171922?style=for-the-badge"></a>
</p>

**Sayt:** https://mirzaboyev-testing.github.io/andoza/
**Dev (sinov) versiyasi:** https://mirzaboyev-testing.github.io/andoza/dev/ — `dev` branch’dan, ma’lumotlari asosiy saytdan alohida.

[![ANDOZA landing](docs/screenshots/landing.png)](https://mirzaboyev-testing.github.io/andoza/)

## Bir bosishda kirish

Parol kerak emas. Havolani bosing, sayt kerakli rol bilan darhol ochiladi.

| Kim sifatida | Havola |
|---|---|
| Dizayner (Dilnoza, texnik dizayner) | [Dizayner kabinetini ochish](https://mirzaboyev-testing.github.io/andoza/login/?as=u_dilnoza) |
| Buyurtmachi: fabrika (Bahor Tekstil) | [Buyurtmachi kabinetini ochish](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor) |
| Buyurtmachi: shaxsiy mijoz (Shahlo, to‘y libosi) | [Shaxsiy mijoz kabinetini ochish](https://mirzaboyev-testing.github.io/andoza/login/?as=c_shahlo) |
| AI buyurtmani darhol sinash | [Aqlli buyurtma: bir jumla → to‘liq topshiriq](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fbriefs%2Fnew%3Ftext%3DBizga%20yozgi%20ayollar%20ko%E2%80%98ylagi%20kerak%2C%20paxtadan%2C%20500%20dona%2C%20may%20oxirigacha%20tayyor%20bo%E2%80%98lsin.) |
| Jarayon kartasi va mualliflik muhri | [Atlas trench kartasi](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fportfolio%2Fview%3Fid%3Dp_trench) |
| Bosqichli to‘lov (escrow) | [Faol shartnoma](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fcontracts%2Fview%3Fid%3Dct_shirt) |

Rolni o‘zingiz tanlamoqchi bo‘lsangiz: [ro‘yxatdan o‘tish](https://mirzaboyev-testing.github.io/andoza/login/) (birinchi ekran: «Men dizaynerman» yoki «Menga dizayner kerak»). [Email bilan kirish](https://mirzaboyev-testing.github.io/andoza/login/?mode=signin) ham ishlaydi: har bir demo hisob `ism@demo.andoza`, parol `demo1234` (masalan, `dilnoza@demo.andoza`, `bahor@demo.andoza`, `shahlo@demo.andoza`).

Ro‘yxatdan o‘tish 3 qadamdan iborat: rol → email va parol → profil (dizayner uchun mutaxassislik, daraja, ko‘nikma, uslub; buyurtmachi uchun turi va «nima kerak»). «Nima kerak» yozilsa, keyingi sahifada AI uni darhol buyurtmaga aylantiradi.

## Ekranlar

| Jarayon kartasi | Bosqichli to‘lov |
|---|---|
| [![Jarayon kartasi](docs/screenshots/process-card.png)](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fportfolio%2Fview%3Fid%3Dp_trench) | [![Escrow](docs/screenshots/escrow.png)](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fcontracts%2Fview%3Fid%3Dct_shirt) |
| **Dizayner kabineti** | **Arizalar: saralash va solishtirish** |
| [![Dizayner kabineti](docs/screenshots/designer-dashboard.png)](https://mirzaboyev-testing.github.io/andoza/login/?as=u_dilnoza) | [![Arizalar](docs/screenshots/proposals.png)](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fbriefs%2Fview%3Fid%3Db_dress) |
| **Dizayner profili (LinkedIn kabi)** | **Ishlar lentasi** |
| [![Dizayner profili](docs/screenshots/profile.png)](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fdesigners%2Fview%3Fslug%3Djasur-toshmatov) | [![Ishlar](docs/screenshots/works.png)](https://mirzaboyev-testing.github.io/andoza/login/?as=c_bahor&next=%2Fworks) |

<img alt="Telefonda" src="docs/screenshots/mobile.png" width="300">

## Ikki rol

| Rol | Kim | Nima qiladi |
|---|---|---|
| **Dizayner** | Fashion dizayner, konstruktor, texnik, print, 3D dizayner, stilist, kashtachi | LinkedIn kabi profil (ishlar, tajriba, ta’lim, sertifikat), mos buyurtmalarga ariza, bosqichma-bosqich topshirish va to‘lov olish, andoza va print sotish, karyera darajalari |
| **Buyurtmachi** | Fabrika, brend, onlayn do‘kon yoki shaxsiy mijoz (masalan, to‘y libosi kerak bo‘lgan odam) | Bir jumlada buyurtma yozish (AI to‘ldiradi), arizalarni saralash va solishtirish, eng mosini tanlash, pulni escrow’ga qo‘yish, bosqichlarni qabul qilish, sharh qoldirish |

Kirish sahifasida rol tanlanadi: «Men dizaynerman» yoki «Menga dizayner kerak». Tayyor personalar: Dilnoza, Madina, Zarina (dizaynerlar), Bahor Tekstil, Oydin Atelier, Shahlo Olimova (buyurtmachilar). Demo personalar parolsiz, bir bosishda ochiladi; o‘z hisobingiz email va parol bilan.

## Biznes model

**Buyurtmachi to‘lamaydi.** Fabrika, brend, butik yoki to‘y libosi buyurtmachisi buyurtma joylashi, arizalarni ko‘rishi, solishtirishi va dizaynerni tanlashi bepul. Escrow’ga aynan kelishilgan summani qo‘yadi, ustiga xizmat haqi yo‘q.

**Dizayner faqat pul olganda to‘laydi** (Upwork modeli). Har bosqich puli dizaynerga o‘tganda platforma komissiyani ushlab qoladi:

| Holat | Komissiya | 8 500 000 so‘mlik bitimda dizaynerga |
|---|---|---|
| Standart | 7% | 7 905 000 so‘m |
| Takroriy mijoz, talaba yoki junior | 5% | 8 075 000 so‘m |

Komissiya shartnoma boshlanganda qotiriladi (`Contract.feePct`), har to‘lovda ushlangan summa `Milestone.fee` da saqlanadi. Qoidalar bitta joyda: `lib/rules.ts`.

Qo‘shimcha daromad yo‘llari (buyurtmachiga tegmaydi):

| Yo‘l | Narx | Holati |
|---|---|---|
| Do‘kondan ulush (andoza, print, tech pack shabloni) | sotuvning 10% | ishlaydi |
| Dizayner Pro obunasi: statistika, AI portfolio yordamchisi, «Pro» belgisi | 49 000 so‘m/oy | keyingi bosqich |
| Ishni «Ishlar» lentasida ko‘tarish | 15 000 so‘m/7 kun | keyingi bosqich |
| Mahorat sinovi sertifikati (darslar bepul) | 39 000 so‘m | keyingi bosqich |

Narxlar taxminiy, bozor sinovidan keyin aniqlanadi.

## Demo ssenariysi (3 daqiqa)

1. **Bahor Tekstil** sifatida kiring → «Yangi buyurtma» → misol jumla → «AI bilan to‘ldirish». Maydonlar to‘ladi, o‘ngda mos dizaynerlar chiqadi → e’lon qiling.
2. «Yozgi ayollar ko‘ylagi · 500 dona» buyurtmasi → arizalar bosqichlarda (Yangi, Ko‘rildi, Saralangan, Intervyu), «AI tavsiyasi» va 3 tagacha arizani yonma-yon solishtirish → Dilnoza’ni «Tanlash» → pul escrow’ga tushadi, buyurtmachidan 0% xizmat haqi.
3. Profil menyusi → «Boshqa rolga o‘tish» → **Dilnoza Karimova** → Shartnoma → «Topshirish» (istalgan rasm yoki PDF) → fayl SHA-256 bilan muhrlanadi.
4. Yana Bahor Tekstil → «Qabul qilish va to‘lash» → santimetr lentasida 30% to‘landi. Dilnoza’ga komissiya (5% yoki 7%) ushlanib, qolgani o‘tadi; dizayner kabinetida «Daromad» kartasi.
5. «Ishlar» lentasi → dizayner profili (LinkedIn kabi: Umumiy, Ishlar, Xizmatlar, Tajriba, Sharhlar) → jarayon kartasi → «Muhrni tekshirish».
6. Do‘kon → litsenziya tanlab sotib olish (buyurtmachi demo balansidan to‘laydi, sotuvchiga 10% ulushdan keyingi summa). Karyera → mahorat sinovi → pasportga yangi belgi.

Qayta ko‘rsatish uchun: profil menyusi → «Demo ma’lumotlarini tiklash» (tasdiqlashni so‘raydi; shu brauzerda ochilgan hisoblar ham o‘chadi).

## Qanday ishlaydi

GitHub Pages faqat statik fayllarni beradi, shuning uchun bu versiya **to‘liq brauzerda** ishlaydi:

- Ma’lumotlar brauzerning `localStorage` xotirasida saqlanadi. Har bir tashrif buyuruvchi o‘z demo nusxasini oladi.
- Bosqichga yuklangan rasmlar brauzerda kichraytirilib saqlanadi; do‘kon fayllari asl holida (400 KB dan kattasining faqat nomi va muhri qoladi). Mualliflik muhri asl faylning SHA-256 xeshi.
- Brauzer xotirasi to‘lsa, sayt bir marta ogohlantiradi: o‘zgarishlar saqlanmaydi, «Demo ma’lumotlarini tiklash» yordam beradi.
- AI buyurtma tahlili offline o‘zbekcha parser bilan ishlaydi (brauzerda API kalit saqlab bo‘lmaydi).

To‘liq server versiyasi (Next.js server funksiyalari, JSON baza, Claude API bilan buyurtma tahlili) **`server-version`** branch’ida saqlangan. Uni Vercel kabi Node hostingga chiqarish mumkin.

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

Ish tartibi: o‘zgarishlar avval `dev` branch’ga push qilinadi va https://mirzaboyev-testing.github.io/andoza/dev/ da tekshiriladi, tayyor bo‘lgach `main`ga qo‘shiladi. `.github/workflows/pages.yml` har push’da ikkala branch’ni yig‘ib, bitta Pages saytiga joylaydi: `main` → `/andoza/`, `dev` → `/andoza/dev/`.

## Tuzilma

| Papka | Nima bor |
|---|---|
| `app/(app)/` | Kirgandan keyingi sahifalar: dashboard, designers, companies, portfolio, works, briefs, contracts, shop, jobs |
| `app/login`, `app/page.tsx` | Rol tanlab kirish, ochiq landing sahifa |
| `lib/types.ts` | Barcha ma’lumot turlari |
| `lib/db.ts`, `lib/seed.ts` | Brauzer bazasi va demo ma’lumotlar |
| `lib/match.ts` | Moslik formulasi: 40% ko‘nikma, 25% uslub, 20% reyting, 15% tajriba |
| `lib/ai/` | O‘zbekcha buyurtma parser |
| `lib/actions/` | Amallar (har modulga alohida fayl) |
| `components/ui`, `components/art` | Dizayn tizimi: tugmalar, moslik halqasi, santimetr lentasi, mato «rasm»lari |
| `docs/` | Agentlarga ish taqsimoti va statik versiyaga o‘tkazish yo‘riqnomasi |

Texnologiyalar: Next.js 16 (static export), React 19, Tailwind CSS 4, TypeScript. Shriftlar loyiha ichida (Bodoni Moda, Instrument Sans, IBM Plex Mono).

## Hozircha demo rejimida

- To‘lov haqiqiy emas: balans va escrow demo pul bilan (keyin Payme / Click).
- Demo personalar parolsiz, bir bosishda ochiladi; o‘z hisobingiz email va parol bilan (hisoblar faqat shu brauzerda saqlanadi).
- Mahorat sinovi topshirilganda belgi darhol beriladi.
