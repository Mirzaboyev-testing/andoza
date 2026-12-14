# ANDOZA: muammo, yechim va pitch tahlili

Manbalar: tadqiqot fayli (**R**, § bo‘lim) va `andoza_master_tahlil.md` (**MT**). Faylda yo‘q narsa `[yetishmaydi]`, internetdan olingani `[tashqi manba]`.

## 1. Muammo xulosasi

- **M1. Dizaynerlarda tajriba va ish yetishmaydi.** Fiverr’da tech pack `$5–$20` dan `$125–$280` gacha, sifatni tekshirish qiyin (R §1, §3C). Upwork’da tasdiqlangan ish tarixi bor texnik dizaynerlar `$10K–$60K+` ishlab topgan (R §3C), ya’ni tarix daromadga aylanadi. Coroflot’da kiyim bo‘yicha jonli e’lonlar juda kam (R §1). Mahalliy ta’lim darajasi `[yetishmaydi: O‘zbekiston dizaynerlari bo‘yicha so‘rovnoma]`.
- **M2. Kompaniyalar dizayner topolmaydi, ishonch yo‘q.**
  - Sewport’da 1 149 ijrochidan login’siz faqat 8 tasi ko‘rinadi.
  - Fiverr’da yuqori 4 o‘rin reklama.
  - Behance’da faqat bitta `From US$` narx bor, jarayon isboti yo‘q.
  - Pietra’da dizaynerlar `$0.99/dona` fabrika spami orasida qolib ketgan (R §1, §3).
  - Biznes egasi BOM, POM, DXF so‘rashni bilmaydi (R §4).
- **M3. To‘lovsiz yo‘qolish.** Escrow bor joyda (Sewport 70/30 yoki 100% yakunda, Upwork bosqichli) buyurtma → taklif → topshirish oqimi ishlaydi. StyleCareers va Coroflot’da platforma ichida shartnoma ham, xavfsiz to‘lov ham yo‘q (R §1, MT §1). Mahalliy to‘lanmagan buyurtmalar ulushi `[yetishmaydi]`.

**Eng ildizlisi M3.** Kafolat bo‘lmasa, dizayner oldindan pul so‘raydi. Kompaniya esa sifatni oldindan tekshira olmagani uchun bermaydi. Shundan M2 va M1 kelib chiqadi.

## 2. Yechim g‘oyalari

**M3: to‘lov xavfi**
1. **Oldindan escrow va 30/40/30.**
   - Nima qiladi: pul ish boshlanishidan oldin platformada turadi, har bosqich qabul qilinganda bir qismi o‘tadi.
   - Kim foyda ko‘radi: dizayner pulga kafolat oladi, buyurtmachi to‘laganini oladi.
   - MVP’da: «Tanlash» bosilganda balans escrow’ga o‘tadi, santimetr lentasida ko‘rinadi.
2. **Asl fayl qulfi.**
   - Nima qiladi: buyurtmachi qabul qilmaguncha faqat suv belgili ko‘rinish va avtomatik tekshiruvni (format, SHA-256) ko‘radi.
   - Kim foyda ko‘radi: dizayner. Faylni olib qochishning iloji yo‘q.
   - MVP’da: bosqich kartasida xira ko‘rinish va «to‘lovgacha qulflangan» yozuvi.
3. **72 soat avtomatik to‘lov.**
   - Nima qiladi: buyurtmachi javob bermasa, pul dizaynerga o‘zi o‘tadi. Fiverr’da bu muddat 3 kun `[tashqi manba]`.
   - Kim foyda ko‘radi: dizayner.
   - MVP’da: teskari sanoq.

**M2: ishonch**
1. **Jarayon kartasi va SHA-256 muhr.** Eskizdan namunagacha fayl isboti bo‘ladi. MVP’da bor.
2. **Ikki tomonlama reyting.** Dizayner ham buyurtmachini baholaydi, buyurtmachi profilida to‘lov intizomi ko‘rinadi.
3. **5 ta taklif qulfi** (Coroflot usuli, R §3D) va moslik sababi bilan Top-3.

**M1: tajriba**
1. **Mini-darslar va mahorat sinovi.** Tech pack, grading va mualliflik bo‘yicha. Sinovdan o‘tgan dizayner tasdiqlangan belgi oladi.
2. **Mentor ko‘rigi.** Senior dizayner junior’ning jarayon kartasiga izoh beradi.
3. **Junior’ga adolatli moslik.** Sharhi yo‘q dizaynerning ishonch balli kartalar va sinovdan hisoblanadi. Tugagan shartnoma esa buyurtmachi tasdiqlagan kartaga aylanadi.

## 3. Eng yaxshi paket: «Kafolatlangan bitim»

**Tarkibi:** escrow 30/40/30, fayl qulfi, 72 soat avtomatik to‘lov, bosqich chek-listi (BOM, POM, DXF) va ikki tomonlama reyting.

**Nega aynan shu:**
- To‘g‘ridan-to‘g‘ri ildiz muammo M3’ni yopadi.
- R topgan bo‘shliqni yopadi: umumiy platformalarda escrow bor, lekin fashion buyurtma va texnik fayl isboti yo‘q (R §4). Paket shu ikkalasini birlashtiradi.
- Hammasi MVP’da ishlaydi, demo 60 soniya oladi.

**Xavflar:**
- **To‘lov hamkori.** Pulni ushlab turish uchun litsenziyali hamkor kerak. Payme, ATMOS va Paylov’da hold imkoniyati borligi aytilgan `[tashqi manba, tekshirish kerak]`.
- **Sifat bo‘yicha nizo.** Mediator va javob muddati kerak.
- **100% oldindan to‘lov.** Buyurtmachi bundan qochishi mumkin.
- **Skrinshot.** Suv belgili ko‘rinishni skrinshot qilish mumkin. Lekin DXF va tech pack faylisiz ishlab chiqarib bo‘lmaydi.

## 4. Sayt bilan moslik (zip’dagi jamoa sayti)

**Bor (UI darajasida):** escrow lentasi, «Takliflar qulfi n/5», bosqich chek-listi va formatlari, suv belgili preview, biznes profili, karyera, 4 mini-dars, hamjamiyat, yarmarka.

**Ishlamaydi yoki yo‘q:** escrow soxta (pul tekshirilmaydi, xesh qattiq yozilgan); `/briefs` kompilyatsiya bo‘lmaydi; kirish tizimi yo‘q; AI faqat ko‘rinish uchun; biznes profili statik; rasmlar manbasi noma’lum.

**Hakaton uchun qilganimiz:** foydali g‘oyalarni ishlaydigan ANDOZA MVP’ga ko‘chirdik. Bular: fayl qulfi, 72 soat, chek-list, 5 taklif, buyurtmachi profili, xizmat paketlari, darslar, mentor ko‘rigi. Demo: https://mirzaboyev-testing.github.io/andoza/dev/

## 5. Pitch reja (3 daqiqa `[yetishmaydi: pitch vaqti va baholash mezonlari]`)

| Vaqt | Bo‘lim | Mazmun |
|---|---|---|
| 0:00–0:25 | Muammo | «Dizayner ishini topshirdi, buyurtmachi to‘lamay yo‘qoldi.» Uchta muammo, ildizi bitta: kafolat yo‘q |
| 0:25–0:50 | Yechim | «Kafolatlangan bitim»: pul oldindan, fayl qulfda, 72 soatda avtomatik to‘lov |
| 0:50–2:05 | Demo | Bir jumla → AI buyurtma → Top-5 → Tanlash (escrow) → topshirish → buyurtmachi suv belgili ko‘rinishni ko‘radi → qabul: 30% o‘tdi, fayl ochildi → buyurtmachi profili → junior: dars, sinov, belgi |
| 2:05–2:25 | Bozor | 1 409 eksportchi korxona (MT §1). Tech pack global narxi `$60–$250` (R §1, MT §2). Mahalliy bozor hajmi `[yetishmaydi]` |
| 2:25–2:45 | Daromad | Buyurtmachi 0%. Dizayner to‘lov olganda 7% yoki 5%. Qo‘shimcha: do‘kon 10%, Pro obuna `[taxminiy]` |
| 2:45–3:00 | Nega biz | Fashion tilida, ishlaydigan escrow mantig‘i, mahalliy CAD (Grafis, Gemini, Wilcom), so‘mda hisob |

## 6. Jyuri savollari

1. **«Behance yoki Upwork bor-ku?»** Ularda escrow bor, lekin fashion buyurtma va texnik fayl isboti yo‘q. Sewport hammasini paywall ortiga yopgan (8/1 149), Pietra’da fabrika spami bor (R §1, §4).
2. **«Buyurtmachi faylni ko‘rib qochsa-chi?»** Pul oldindan escrow’da turadi. Asl fayl qabulgacha qulflangan. Buyurtmachi 72 soat javob bermasa, pul dizaynerga o‘tadi.
3. **«Pulni ushlab turish qonuniymi?»** Pulni biz emas, litsenziyali to‘lov hamkori hold orqali ushlab turadi `[tashqi manba, tekshiriladi]`. MVP’da demo balans ishlatilgan.
4. **«Sifat bo‘yicha nizo bo‘lsa?»** Chek-list nimani topshirish kerakligini oldindan belgilaydi. Bosqichni izoh bilan qaytarish mumkin, ikkala tomon bir-birini baholaydi. Keyingi bosqichda mediator qo‘shiladi.
5. **«Pulni qanday topasiz?»** Buyurtmachidan olmaymiz, fabrika kirishdan qo‘rqmaydi. Dizayner pul olganda 7% (takroriy mijoz, talaba, junior 5%): dizayner pul ko‘rmasa, biz ham ko‘rmaymiz.

## Qaror kerak bo‘lgan savollar

1. Pitch vaqti va baholash mezonlari qanday? Demo qismi shunga moslanadi.
2. Qaysi to‘lov hamkori (Payme, ATMOS yoki Paylov) va qaysi model: 100% oldindan yoki faqat birinchi bosqich?
3. Jyuriga qaysi versiyani ko‘rsatamiz: ANDOZA MVP (dev → main) yoki jamoa saytini?
