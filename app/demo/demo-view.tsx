"use client";

import { useState, type ReactNode } from "react";
import { useDB } from "@/lib/db";
import { useSessionUser } from "@/lib/session";
import { resetDemo } from "@/lib/actions/auth";
import { withBase } from "@/lib/env";
import { som } from "@/lib/format";
import { COMPANY_KIND_LABEL } from "@/lib/labels";
import { AUTO_RELEASE_HOURS, COMPARE_LIMIT, CUSTOMER_FEE_PCT, REDUCED_FEE_PCT, STANDARD_FEE_PCT, contractFeePct, splitPayout } from "@/lib/rules";
import { IkatDefs } from "@/components/art/art";
import { Avatar, Button, ButtonLink, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { LandingFooter, LandingHeader, Wrap } from "@/components/landing/sections";

// /demo — "60 soniyada ANDOZA": six steps for a jury or a first-time visitor. Every
// button signs in as the right persona and opens the exact page (/login?as=…&next=…).

const SAMPLE = "Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin.";
const CONTRACT = "ct_shirt";

/** One-click persona link; next/link adds the base path (GitHub Pages). */
function demoHref(as: string, next: string): string {
  return `/login?as=${as}&next=${encodeURIComponent(next)}`;
}

type Step = {
  title: string;
  as: string;
  path: string;
  cta: string;
  does: ReactNode;
  look: ReactNode[];
  note?: ReactNode;
};

export function DemoView() {
  const db = useDB();
  const me = useSessionUser();
  const toast = useToast();
  const [resetting, setResetting] = useState(false);

  // Step 4 money, live from the store: the contract's second milestone and its commission.
  const contract = db.contracts.find((c) => c.id === CONTRACT);
  const feePct = contract ? contractFeePct(contract, db) : STANDARD_FEE_PCT;
  const ms = db.milestones.filter((m) => m.contractId === CONTRACT).sort((a, b) => a.order - b.order)[1];
  const split = ms ? splitPayout(ms.amount, feePct) : null;

  const steps: Step[] = [
    {
      title: "Bir jumladan buyurtma",
      as: "c_bahor",
      path: `/briefs/new?text=${encodeURIComponent(SAMPLE)}`,
      cta: "Buyurtma yozish",
      does: (
        <>
          Jumla maydonga o‘zi tushadi va AI uni darhol tahlil qiladi. Matnni o‘zgartirsangiz, <b className="font-semibold">«AI bilan to‘ldirish»</b>ni bosing,
          maydonlarni tekshirib, e’lon qiling.
        </>
      ),
      look: [
        "Jumladagi har so‘z qaysi maydonga aylangani ko‘rinadi: mavsum, kategoriya, mato, miqdor, muddat",
        "AI aniqlashtiruvchi savol beradi, mos dizaynerlar moslik foizi bilan jonli chiqadi",
      ],
    },
    {
      title: "AI studiya: eskizdan tech pack",
      as: "c_bahor",
      path: "/ai",
      cta: "AI studiyani ochish",
      does: (
        <>
          Namunalardan birini bosing yoki eskiz, foto yuklab <b className="font-semibold">«Tahlil qilish»</b>ni bosing. AI rasmdan tech pack qoralamasini tuzadi.
        </>
      ),
      look: [
        "Siluet, mato va ranglar, POM o‘lcham jadvali, BOM va tikish ketma-ketligi",
        "«Buyurtma yaratish» natijani bir jumlali buyurtmaga aylantiradi",
      ],
      note: "AI kaliti ulanmagan nusxada sahifa buni ochiq aytadi; aqlli buyurtma (1-qadam) AI’siz ham ishlaydi.",
    },
    {
      title: "Arizalarni solishtirish va tanlash",
      as: "c_bahor",
      path: "/briefs/view?id=b_dress",
      cta: "Arizalarni ko‘rish",
      does: (
        <>
          «AI tavsiyasi»ni o‘qing, {COMPARE_LIMIT} tagacha arizani belgilab <b className="font-semibold">«Solishtirish»</b>ni bosing, so‘ng eng mosiga{" "}
          <b className="font-semibold">«Tanlash»</b>.
        </>
      ),
      look: [
        "AI tavsiyasi formulasi ochiq: moslik, narx byudjetda va reyting",
        "Tanlashda summa balansdan escrow’ga o‘tadi va 30 / 40 / 30 bosqichga bo‘linadi",
        `Buyurtmachi uchun xizmat haqi ${CUSTOMER_FEE_PCT}%: ustiga hech narsa qo‘shilmaydi`,
      ],
    },
    {
      title: "Dizayner bosqichni topshiradi",
      as: "u_dilnoza",
      path: `/contracts/view?id=${CONTRACT}`,
      cta: "Dizayner sifatida ochish",
      does: (
        <>
          «{ms?.title ?? "Tech pack + andoza"}» bosqichida <b className="font-semibold">«Topshirish»</b>ni bosing, istalgan kichik rasm (PNG, JPG) yoki PDF
          yuklang, ro‘yxatdagi bandlarni belgilab <b className="font-semibold">«Topshirish va muhrlash»</b>ni bosing.
        </>
      ),
      look: [
        "Fayl SHA-256 bilan muhrlanadi va to‘lovgacha qulflanadi: buyurtmachi faqat suv belgili ko‘rinishni ko‘radi",
        split && ms ? (
          <>
            Hisob-kitob oldindan ko‘rinadi: {som(ms.amount)} − {feePct}% komissiya = <b className="font-semibold">{som(split.net)}</b> qo‘lingizga tegadi
            {feePct === REDUCED_FEE_PCT ? ` (takroriy mijoz, odatda ${STANDARD_FEE_PCT}%)` : ""}
          </>
        ) : (
          `Komissiya (${STANDARD_FEE_PCT}% yoki ${REDUCED_FEE_PCT}%) va qo‘lingizga tegadigan summa oldindan ko‘rinadi`
        ),
      ],
    },
    {
      title: "Buyurtmachi qabul qiladi va to‘laydi",
      as: "c_bahor",
      path: `/contracts/view?id=${CONTRACT}`,
      cta: "Buyurtmachi sifatida ochish",
      does: (
        <>
          Topshirilgan faylni suv belgili ko‘rinishda ko‘ring va <b className="font-semibold">«Qabul qilish va to‘lash»</b>ni bosing. Yoki izoh bilan qaytaring.
        </>
      ),
      look: [
        "Avtomatik tekshiruv fayl turi va muhrini ko‘rsatadi; asl fayl faqat bosqich to‘langach ochiladi",
        `${AUTO_RELEASE_HOURS} soat qoidasi: javob bo‘lmasa, bosqich puli dizaynerga o‘zi o‘tadi`,
        "Oxirgi bosqichdan keyin ikki tomon bir-birini baholaydi",
      ],
      note: "Avval 4-qadamni bajaring: topshirilgan fayl shundan keyin paydo bo‘ladi.",
    },
    {
      title: "Isbotli portfolio va muhr",
      as: "c_bahor",
      path: "/works?q=Jasur",
      cta: "Ishlar lentasini ochish",
      does: (
        <>
          Lenta Jasur Toshmatovning ishlariga saralangan. Uning profilini yoki ishini oching, jarayon kartasida <b className="font-semibold">«Muhrni tekshirish»</b>ga
          tushing va «Asl nusxa» bilan «1 bayt o‘zgartirilgan»ni sinang.
        </>
      ),
      look: ["Har bosqich fayli sana va muallif nomi bilan muhrlangan", "Bitta bayt o‘zgarsa ham muhr mos kelmaydi; fayl serverga yuborilmaydi"],
    },
  ];

  async function onReset() {
    setResetting(true);
    try {
      if (await resetDemo({ stay: true })) toast("Demo ma’lumotlari tiklandi. 1-qadamdan boshlang.", "ok");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-clip">
      <IkatDefs />
      <LandingHeader user={me} sectionsAt={withBase("/")} />
      <main>
        {/* intro */}
        <section className="pattern-paper border-b border-rule">
          <Wrap className="grid gap-8 pb-10 pt-8 sm:pb-14 sm:pt-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-end lg:gap-14">
            <div>
              <p className="label text-accent!">Demo · parolsiz</p>
              <h1 className="display mt-3 text-[46px] leading-[0.98] sm:text-[72px]">
                60 soniyada <em className="font-normal">ANDOZA</em>
              </h1>
              <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-muted">
                Olti qadam: buyurtmachi bir jumla yozadi, arizalarni solishtirib dizaynerni tanlaydi, dizayner muhrlangan fayl topshiradi, pul escrow’dan bosqichma-bosqich
                o‘tadi. Har tugma kerakli sahifani kerakli persona nomidan ochadi.
              </p>
            </div>
            <div className="grid gap-3 rounded-2xl border border-rule bg-sheet p-4 sm:p-5">
              <div className="flex flex-wrap gap-1.5">
                <Chip tone="ok">✓ Parolsiz</Chip>
                <Chip>Ma’lumotlar shu brauzerda</Chip>
                <Chip>Istalgan payt tiklanadi</Chip>
              </div>
              <p className="text-[13.5px] leading-relaxed text-muted">
                Persona o‘zi almashadi. Keyingi qadam uchun shu sahifaga qayting.
                {me && (
                  <>
                    {" "}
                    Hozir siz <b className="font-semibold text-ink">{me.name.replace(" (demo)", "")}</b> sifatida kirgansiz.
                  </>
                )}
              </p>
              <ol className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-[11px] text-muted" aria-label="Qadamlar">
                {steps.map((s, i) => (
                  <li key={s.title}>
                    <a href={`#qadam-${i + 1}`} className="hover:text-ink">
                      0{i + 1} {s.title.split(":")[0]}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </Wrap>
        </section>

        {/* steps */}
        <section aria-label="Demo qadamlari">
          <Wrap className="py-10 sm:py-16">
            <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {steps.map((s, i) => (
                <StepCard key={s.title} n={i + 1} step={s} />
              ))}
            </ol>
          </Wrap>
        </section>

        {/* troubleshooting + reset */}
        <section className="border-t border-rule bg-sheet">
          <Wrap className="grid gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-14">
            <div>
              <h2 className="display text-[30px] leading-tight sm:text-[36px]">Agar biror narsa ishlamasa</h2>
              <ul className="mt-4 grid gap-2.5 text-[14px] leading-relaxed text-muted">
                {[
                  "Ma’lumot eskirgan yoki qadam boshqacha ko‘rinsa: «Demo ma’lumotlarini tiklash»ni bosing va 1-qadamdan boshlang.",
                  "Boshqa persona kerak bo‘lsa: shu sahifaga qayting va qadam tugmasini bosing, kirish o‘zi almashadi.",
                  "5-qadamda fayl ko‘rinmasa: avval 4-qadamda bosqichni topshiring.",
                  "Ma’lumotlar faqat shu brauzerda saqlanadi: boshqa brauzer yoki maxfiy oynada demo boshidan boshlanadi.",
                ].map((t) => (
                  <li key={t} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2">
                    <span aria-hidden className="text-accent">→</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid content-start gap-3 rounded-2xl border border-rule bg-paper p-4 sm:p-5">
              <p className="label">Boshidan boshlash</p>
              <p className="text-[13.5px] leading-relaxed text-muted">Barcha o‘zgarishlar va shu brauzerda ochilgan hisoblar o‘chadi, demo ma’lumotlar asl holiga qaytadi.</p>
              <Button type="button" variant="ghost" onClick={() => void onReset()} disabled={resetting} className="w-full sm:w-fit">
                Demo ma’lumotlarini tiklash
              </Button>
            </div>
          </Wrap>
        </section>
      </main>
      <LandingFooter sectionsAt={withBase("/")} />
    </div>
  );
}

function StepCard({ n, step }: { n: number; step: Step }) {
  const db = useDB();
  const user = db.users.find((u) => u.id === step.as);
  const kind = db.companies.find((c) => c.userId === step.as)?.kind;
  const title = db.designers.find((d) => d.userId === step.as)?.title;
  const sub = user?.role === "company" ? `Buyurtmachi · ${kind ? COMPANY_KIND_LABEL[kind] : "kompaniya"}` : `Dizayner · ${title ?? ""}`;

  return (
    <li id={`qadam-${n}`} className="flex scroll-mt-20 flex-col gap-4 rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <span className="display text-[40px] italic leading-none text-accent">0{n}</span>
        <span className="label">≈ 10 soniya</span>
      </div>
      <h2 className="display text-[26px] leading-tight sm:text-[30px]">{step.title}</h2>

      {user && (
        <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-rule bg-paper p-3">
          <Avatar name={user.name} id={user.id} hue={user.hue} size={40} />
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold">Siz: {user.name.replace(" (demo)", "")}</span>
            <span className="block truncate text-[12.5px] text-muted">{sub}</span>
          </span>
        </div>
      )}

      <div>
        <p className="label">Nima qilasiz</p>
        <p className="mt-1.5 text-[14.5px] leading-relaxed">{step.does}</p>
        {n === 1 && <p className="display mt-2.5 border-l-2 border-accent pl-3 text-[17px] italic leading-snug text-muted">«{SAMPLE}»</p>}
      </div>

      <div>
        <p className="label">Nimaga qarang</p>
        <ul className="mt-1.5 grid gap-1.5 text-[13.5px] leading-snug text-muted">
          {step.look.map((t, i) => (
            <li key={i} className="grid grid-cols-[16px_minmax(0,1fr)] gap-1.5">
              <span aria-hidden className="text-ok">
                ✓
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>

      {step.note && <p className="rounded-xl bg-warn-soft px-3 py-2 text-[12.5px] font-medium leading-snug text-warn">{step.note}</p>}

      <ButtonLink href={demoHref(step.as, step.path)} className="mt-auto w-full">
        {step.cta} →
      </ButtonLink>
    </li>
  );
}
