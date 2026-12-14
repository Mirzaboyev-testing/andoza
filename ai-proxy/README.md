# andoza-ai: AI proxy (Cloudflare Worker)

ANDOZA sayti GitHub Pages’da statik ishlaydi, serveri yo‘q. Gemini API kalitini brauzerga qo‘yib bo‘lmaydi: kalit sahifa kodida ko‘rinadi va istalgan odam uni olib, bizning hisobimizdan ishlatadi. Shuning uchun sayt bilan Gemini o‘rtasida kichik proxy turadi:

```
Brauzer (GitHub Pages) → POST https://andoza-ai.<akkaunt>.workers.dev/v1/brief | /v1/techpack
  → Worker: origin tekshiruvi, hajm limiti, IP bo‘yicha 12 so‘rov/daqiqa, kalit shu yerda (secret)
  → Gemini generateContent (JSON schema bilan) → tekshirilgan JSON → brauzer
```

- Kalit faqat Cloudflare secret’ida (`GEMINI_API_KEY`). Repoda ham, saytda ham yo‘q.
- Faqat ruxsat berilgan saytlar chaqira oladi (`ALLOWED_ORIGINS`), boshqalar 403 oladi.
- Worker rasm, matn va kalitni log qilmaydi. Logda faqat yo‘nalish, status, vaqt, model va token soni.
- AI ishlamasa, sayt offline o‘zbekcha parserga o‘tadi, demo to‘xtamaydi.
- Shartnoma (yo‘nalishlar, limitlar, javob turlari): `lib/ai/contract.ts`. Gemini chaqiruvi, promptlar va javobni tekshirish: `lib/ai/gemini.ts` (Worker ham, brauzer ham shu faylni ishlatadi).

## Yo‘nalishlar

| Yo‘nalish | Nima qiladi |
|---|---|
| `GET /v1/health` | `{ ok, configured, model, mock }`: kalit qo‘yilganmi, qaysi model |
| `POST /v1/brief` | `{ text, today }` → brief maydonlari (kategoriya, soni, muddat, byudjet, ko‘nikmalar…) |
| `POST /v1/techpack` | `{ image (base64), mime, note? }` → tech pack qoralamasi (POM, BOM, tikish ketma-ketligi…) |

Xato kodlari: 400 `bad_request`, 403 `forbidden_origin`, 413 `too_large`, 429 `rate_limited` (`retryAfter`), 502 `upstream`, 503 `not_configured`, 504 `timeout`. Har bir javob JSON, `Cache-Control: no-store`.

## Narx

Narxlar 14-dekabr 2026 holatiga rasmiy sahifalardan tekshirildi. Kurs `[taxminiy]`: 1 $ ≈ 12 700 so‘m.

| Qism | Bepul | To‘lovli | Manba |
|---|---|---|---|
| Cloudflare Workers | Kuniga 100 000 so‘rov, so‘rovga 10 ms CPU. Gemini javobini kutish (`fetch`) CPU vaqtiga kirmaydi | Workers Paid: oyiga 10 mln so‘rov kiradi | https://developers.cloudflare.com/workers/platform/limits/ , https://developers.cloudflare.com/workers/platform/pricing/ |
| Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`, Stable) | Free tier bor, kunlik limit bilan. Free tier’da Google kontentni mahsulotini yaxshilash uchun ishlatadi | 1M kirish tokeni $0.25 (matn, rasm), 1M chiqish tokeni $1.50 (thinking tokenlari ham chiqishga kiradi). To‘lovli tarifda kontent o‘qitishga ishlatilmaydi | https://aistudio.google.com/docs/pricing , https://aistudio.google.com/docs/models |
| Taqqoslash uchun | 3.5 Flash-Lite: $0.30 / $2.50; 2.5 Flash-Lite: $0.10 / $0.40 | | https://aistudio.google.com/docs/pricing |

Free tier’ning aniq RPM/RPD limitlari hujjatda yozilmagan, ular AI Studio’dagi rate limit sahifasida ko‘rinadi (https://aistudio.google.com/docs/rate-limits).

**Bitta so‘rov narxi (3.1 Flash-Lite, to‘lovli tarif) `[taxminiy]`:**

| So‘rov | Kirish | Chiqish | Narx |
|---|---|---|---|
| Jumladan brief | ≈ 1 000–1 500 token (prompt + matn) | ≈ 600 token | ≈ $0.0012–0.0013 ≈ 15–17 so‘m |
| Eskizdan tech pack | rasm + ≈ 1 000 token prompt ≈ 2 100 token | ≈ 1 200 token | ≈ $0.0023 ≈ 30 so‘m |

Rasm tokeni: Gemini 3 modellarida standart sifatda bitta rasm ≈ 1 120 token (https://ai.google.dev/gemini-api/docs/media-resolution). Eski modellarda har 768×768 bo‘lak 258 token, ≤ 384 px rasm 258 token (https://ai.google.dev/gemini-api/docs/tokens). Sayt rasmni 1024 px gacha kichraytirib yuboradi. Haqiqiy token soni har javobda `usage` maydonida qaytadi.

1 000 ta brief ≈ $1.3, 1 000 ta tech pack ≈ $2.3. Hakaton davrida free tier yetadi: server xarajati 0 so‘m.

## O‘rnatish (jamoa o‘zi bajaradi)

Kerak: Node.js 22.12+ (Wrangler talabi), Cloudflare akkaunti (bepul), Google akkaunti.

1. **Gemini API kaliti.** https://aistudio.google.com/apikey sahifasida «Create API key» bosing va kalitni nusxalang. Kalitni hech qayerga commit qilmang.
2. **Paketlarni o‘rnatish:**
   ```bash
   cd ai-proxy
   npm install
   ```
3. **Cloudflare’ga kirish** (brauzer ochiladi):
   ```bash
   npx wrangler login
   ```
4. **Kalitni secret qilib qo‘yish** (so‘raganda kalitni joylang):
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```
5. **Deploy:**
   ```bash
   npx wrangler deploy
   ```
   Oxirida `https://andoza-ai.<akkaunt>.workers.dev` manzili chiqadi.
6. **Saytga ulash.** GitHub repo → Settings → Secrets and variables → Actions → **Variables** → New repository variable: nomi `AI_URL`, qiymati 5-qadamdagi manzil (oxirida `/` siz). Keyin `main` yoki `dev` ga push qiling yoki Actions’da «GitHub Pages» workflow’ini qo‘lda ishga tushiring. Workflow uni `NEXT_PUBLIC_AI_URL` qilib build’ga beradi.
7. **Tekshirish:**
   ```bash
   curl https://andoza-ai.<akkaunt>.workers.dev/v1/health
   # {"ok":true,"configured":true,"model":"gemini-3.1-flash-lite","mock":false}
   ```

Sayt boshqa manzilda ochilsa (masalan, o‘z domeningiz), uni `wrangler.jsonc` dagi `ALLOWED_ORIGINS` ga qo‘shib, qayta `npx wrangler deploy` qiling. Modelni almashtirish: `wrangler.jsonc` dagi `MODEL` (masalan, `gemini-3.5-flash-lite`).

## Lokal ishga tushirish

```bash
cd ai-proxy
cp .dev.vars.example .dev.vars   # AI_MOCK=1: kalitsiz, tayyor namuna javob
npm run dev                       # http://localhost:8787
curl -H "Origin: http://localhost:3100" http://localhost:8787/v1/health
```

Haqiqiy Gemini bilan sinash uchun `.dev.vars` ga `GEMINI_API_KEY=...` yozing va `AI_MOCK=0` qiling. `.dev.vars` git’ga tushmaydi. Saytni proxy bilan lokal ochish: repo ildizida `NEXT_PUBLIC_AI_URL=http://localhost:8787 npm run dev`.

Testlar (Node 22.18+ yoki 24, TypeScript’ni Node o‘zi o‘qiydi):

```bash
npm test
```

## Muammolar

| Belgi | Sabab va yechim |
|---|---|
| `configured: false` | `npx wrangler secret put GEMINI_API_KEY` bajarilmagan |
| 403 `forbidden_origin` | Sayt manzili `ALLOWED_ORIGINS` da yo‘q (protokol va port ham mos bo‘lishi kerak) |
| 429 `rate_limited` | IP limiti (12/daqiqa) yoki Gemini free tier limiti tugagan. Javobdagi `retryAfter` soniya kuting |
| 502 «API kaliti noto‘g‘ri» | Kalit o‘chirilgan yoki xato. Yangi kalit yarating va secret’ni qayta qo‘ying |
| 502 «User location is not supported» | Gemini so‘rov kelgan hududda ishlamaydi (https://ai.google.dev/gemini-api/docs/available-regions) |
| Workers logida CPU limit xatosi | Rasm juda katta. Sayt rasmni 1024 px gacha kichraytiradi; kerak bo‘lsa Workers Paid’ga o‘ting |

Loglarni jonli ko‘rish: `npx wrangler tail`.

Rate limiting binding (`RATE_LIMITER`) Wrangler 4.36.0+ talab qiladi (https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). Limit har bir Cloudflare joylashuvi bo‘yicha alohida sanaladi. Binding bo‘lmasa, Worker limitsiz ishlayveradi.
