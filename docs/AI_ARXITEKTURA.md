# ANDOZA AI: arxitektura, xarajat va kim to‘laydi

Narx va limitlar 14-dekabr 2026 holatiga rasmiy sahifalardan olingan (havolalar pastda). Kurs va hajmlar `[taxminiy]`.

## 1. Nima qiladi

| Funksiya | Kirish | AI nima qiladi | Chiqish |
|---|---|---|---|
| **Eskizdan tech pack** (AI studiya, `/ai`) | Eskiz yoki kiyim fotosi + izoh | Vision: kiyim turi, siluet, mato, ranglar (hex), zona bo‘yicha detallar, POM (M o‘lcham, sm), BOM, tikish ketma-ketligi, kerakli ko‘nikmalar | Tech pack qoralamasi → bir bosishda brief yoki PDF |
| **Bir jumladan brief** (`/briefs/new`) | Buyurtmachi yozgan bitta jumla | Matnni tahlil: kategoriya, mato, soni, muddat, byudjet, ko‘nikma, uslub, aniqlashtiruvchi savollar | To‘ldirilgan brief → moslik formulasi → Top dizaynerlar |

Excel yoki Canva rasmni o‘qib POM va BOM chiqarib bera olmaydi. AI’ni olib tashlasangiz, eskizdan tech pack ham, bir jumladan brief ham yo‘qoladi.

## 2. Arxitektura

```
Brauzer (GitHub Pages, statik)
  │  rasm ≤1024 px JPEG, matn ≤1200 belgi
  ▼
Cloudflare Worker «andoza-ai»  ← API kalit faqat shu yerda (secret)
  │  origin tekshiruvi, hajm limiti, IP bo‘yicha 12 so‘rov/daqiqa
  ▼
Google Gemini (Flash-Lite, JSON schema bilan javob)
  │
  ▼
Worker javobni tekshiradi (enum, son, uzunlik) → brauzer
  │
  ▼
Brief → moslik formulasi → dizayner tanlanadi → escrow
```

- **Nega proxy:** statik saytda kalitni yashirib bo‘lmaydi. Kalit brauzerga tushsa, har kim uni olib o‘z hisobiga ishlatadi.
- **Zaxira:** AI ishlamasa yoki limit tugasa, sayt offline o‘zbekcha parserga o‘tadi. Demo hech qachon to‘xtamaydi.
- **Model almashtiriladi:** shartnoma `lib/ai/contract.ts` da bitta, model `MODEL` o‘zgaruvchisida. Ertaga boshqa provayderga o‘tish faqat `lib/ai/gemini.ts` ni almashtirish.

## 3. Server xarajati

| Qism | Bepul limit | Bizga yetadimi |
|---|---|---|
| GitHub Pages | Statik sayt bepul | Ha |
| Cloudflare Workers Free | Kuniga 100 000 so‘rov. Gemini javobini kutish CPU vaqtiga kirmaydi | Hakaton va birinchi oylar uchun yetadi |
| Gemini API Free tier | Bepul, kunlik limit bilan | Hakaton demosi uchun yetadi |

Hakaton davrida server xarajati **0 so‘m**.

## 4. Token narxi (to‘lovli tarifga o‘tilganda)

Gemini 3.1 Flash-Lite: 1M kirish tokeni $0.25, 1M chiqish tokeni $1.50. Rasm: har 768×768 bo‘lak 258 token.

| So‘rov | Kirish | Chiqish | Bitta so‘rov narxi |
|---|---|---|---|
| Jumladan brief | ~1 200 token | ~600 token | ≈ $0.0012 ≈ 15 so‘m |
| Eskizdan tech pack (1024×768, 4 bo‘lak) | ~2 000 token | ~1 500 token | ≈ $0.003 ≈ 35 so‘m |

Kurs: 1 $ ≈ 12 700 so‘m `[taxminiy]`.

**Misol hajm `[taxminiy]`:** 1 000 faol foydalanuvchi × oyiga 20 AI so‘rov = 20 000 so‘rov ≈ $25–60 (≈ 0,3–0,8 mln so‘m) oyiga.

## 5. Tokenni kim to‘laydi

**ANDOZA to‘laydi**, foydalanuvchi emas. Pul komissiyadan keladi:

- Bitta 8,5 mln so‘mlik bitimdan 7% = 595 000 so‘m komissiya.
- Shu bitimga ketgan AI (5 eskiz + 3 brief) ≈ 220 so‘m, ya’ni komissiyaning 0,04%.
- Bir-ikkita bitim 1 000 foydalanuvchining bir oylik AI xarajatini qoplaydi.

Suiiste’moldan himoya:

| Kim | Limit |
|---|---|
| Buyurtmachi | AI brief bepul, kuniga 10 ta (u bizga bitim olib keladi) |
| Dizayner | Oyiga 10 ta tech pack bepul |
| Dizayner Pro (49 000 so‘m/oy) | Oyiga 300 tagacha tech pack |
| Hammasi | IP bo‘yicha daqiqasiga 12 so‘rov (Worker), Google Cloud’da oylik byudjet chegarasi |

Hozirgi MVP’da faqat IP limiti ishlaydi. Akkaunt bo‘yicha kvota haqiqiy login (server baza) bilan keyingi bosqichda.

## 6. Ma’lumot va mualliflik

- **Free tier:** Google yuborilgan kontentni o‘z mahsulotlarini yaxshilash uchun ishlatishi mumkin. Hakatonda faqat demo rasmlar bilan ishlaymiz.
- **Ishga tushganda:** to‘lovli tarif, unda kontent o‘qitishga ishlatilmaydi. Dizaynerning eskizi uning mulki, buni jyuriga alohida aytamiz.
- Worker rasm, matn va kalitni log qilmaydi. Faqat yo‘nalish, status, vaqt va token soni yoziladi.

## 7. O‘z modelimizni ishga tushirish-chi?

Ochiq modelni o‘z GPU serverimizda yuritish mumkin, lekin GPU server soatbay to‘lanadi va kam foydalanuvchida bo‘sh turadi `[taxminiy]`. Hozir API arzonroq va tezroq. O‘z modeliga hajm katta bo‘lganda yoki ma’lumot O‘zbekistonda qolishi shart bo‘lganda o‘tamiz.

## 8. MVP chegaralari

- Proxy foydalanuvchini tanimaydi (login brauzerda). Himoya: origin, hajm va IP limiti.
- POM raqamlari taxmin: AI qoralama beradi, texnolog yoki dizayner tasdiqlaydi.
- Bir rasm bir so‘rov. Ko‘p rasmli kolleksiya keyingi bosqichda.

## Manbalar

- Gemini narxlari: https://aistudio.google.com/docs/pricing
- Rasm tokenlari: https://aistudio.google.com/docs/image-understanding
- Cloudflare Workers narxi va limitlari: https://developers.cloudflare.com/workers/platform/pricing/ , https://developers.cloudflare.com/workers/platform/limits/
- Rate limiting binding: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
