import Link from "next/link";
import type { StageType } from "@/lib/types";
import { STAGE_FORMATS, STAGE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/format";
import { AUTO_RELEASE_HOURS, REDUCED_FEE_PCT, STANDARD_FEE_PCT } from "@/lib/rules";
import { MILESTONE_PLAN } from "@/components/deal/plan";
import { Wrap } from "./sections";

// "Moda jarayonida ANDOZA": where the product sits in the real garment process
// (idea → patterns → fitting → production → content → sales), on which day, who acts,
// and what ANDOZA hands over at that step. Example: the seed's 500-piece dress order.

type Actor = "buyurtmachi" | "dizayner" | "konstruktor" | "texnolog";

const ACTOR: Record<Actor, { label: string; dot: string }> = {
  buyurtmachi: { label: "Buyurtmachi", dot: "bg-rose" },
  dizayner: { label: "Dizayner", dot: "bg-accent" },
  konstruktor: { label: "Konstruktor", dot: "bg-ok" },
  texnolog: { label: "Fabrika texnologi", dot: "bg-warn" },
};

type Step = {
  /** day of the order: [from] or [from, to] */
  days: [number] | [number, number];
  title: string;
  who: Actor[];
  /** the ANDOZA tool used at this step (bold) and what it does */
  tool: string;
  gives: string;
  /** Jarayon kartasi stages this step leaves behind (names and formats come from lib/labels) */
  stages: StageType[];
  /** formats when the step has no card stage of its own */
  files?: string;
};

const [M1, M2, M3] = MILESTONE_PLAN;

const STEPS: Step[] = [
  {
    days: [1],
    title: "G‘oya va moodboard",
    who: ["buyurtmachi", "dizayner"],
    tool: "AI buyurtma",
    gives: "bir jumladan mato, soni, muddat va byudjet; aniqlashtiruvchi savollar va moslik foizi bilan Top dizaynerlar.",
    stages: ["moodboard"],
  },
  {
    days: [2, 4],
    title: "Eskiz",
    who: ["dizayner"],
    tool: "Bosqich chek-listi",
    gives: "3 ta rangli eskiz va Pantone palitra. Fayl SHA-256 bilan muhrlanadi, to‘lovgacha qulflanadi.",
    stages: ["sketch"],
  },
  {
    days: [5, 8],
    title: "Tech pack",
    who: ["dizayner"],
    tool: "AI studiya",
    gives: "eskizdan tech pack qoralamasi: POM, BOM, detallar. Chek-list: flat, BOM, POM.",
    stages: ["flat", "techpack"],
  },
  {
    days: [9, 12],
    title: "Andoza (lekala) va grading",
    who: ["konstruktor"],
    tool: "DXF + grading S–XL",
    gives: "formati avtomatik tekshiriladi. Buyurtmachi suv belgili ko‘rinishni ko‘radi, asl fayl qulflangan.",
    stages: ["pattern"],
  },
  {
    days: [13, 17],
    title: "Namuna (primerka)",
    who: ["texnolog", "dizayner"],
    tool: "Primerka chek-listi",
    gives: `o‘lchamlar POM bilan solishtiriladi. ${AUTO_RELEASE_HOURS} soat javob bo‘lmasa, pul o‘zi o‘tadi.`,
    stages: ["sample"],
  },
  {
    days: [18, 40],
    title: "Ishlab chiqarish",
    who: ["texnolog"],
    tool: "Fayl qulfi ochiladi",
    gives: "kesishga aynan muhrlangan DXF va tech pack versiyasi ketadi. Bitim yopiladi, ikki tomonlama sharh.",
    stages: [],
    files: "DXF · PDF",
  },
  {
    days: [41, 45],
    title: "Lookbook va sotuv",
    who: ["buyurtmachi", "dizayner"],
    tool: "Jarayon kartasi → portfolio",
    gives: "7/7 bosqich isbot bilan. Do‘kon: andoza va print litsenziyasi.",
    stages: ["lookbook"],
  },
];

const FIRST = [
  {
    who: "Fabrika texnologi",
    side: "buyurtmachi" as Actor,
    example: "Bahor Tekstil · 400 ishchi",
    moment: "Liniya 3 haftadan keyin bo‘shaydi, eksport mijozi faqat eskiz yubordi, tech pack va DXF yo‘q.",
    button: "Yangi buyurtma",
    day: "1-kun",
    why: "Bir jumla yozadi va DXF, grading biladigan dizaynerlarni moslik foizi bilan ko‘radi.",
  },
  {
    who: "Butik egasi",
    side: "buyurtmachi" as Actor,
    example: "Oydin Atelier · 2 do‘kon",
    moment: "Navro‘zga 3 oy qoldi: o‘z brendi ostida 6 look kapsula kerak, fabrika esa DXF so‘raydi.",
    button: "Yangi buyurtma",
    day: "1-kun",
    why: "Dizaynerning eskizdan namunagacha jarayonini oldindan ko‘radi, pulni bosqichma-bosqich beradi.",
  },
  {
    who: "To‘y libosi mijozi",
    side: "buyurtmachi" as Actor,
    example: "Shahlo · aprel to‘yi",
    moment: "To‘yga 4 oy qoldi. Avans berib tikuvchidan aldanganlar haqida eshitgan.",
    button: "Tanlash",
    day: "1–2-kun",
    why: "Pul escrow’da turadi: eskiz yoqmasa izoh bilan qaytaradi, dizayner esa pul borligini ko‘radi.",
  },
  {
    who: "Dizayner yoki konstruktor",
    side: "dizayner" as Actor,
    example: "Dilnoza · konstruktor-modelyer",
    moment: "Telegram’da yuborgan DXF uchun pul kelmadi. Yangi mijoz «avval ishingizni ko‘raylik» deydi.",
    button: "Ariza yuborish",
    day: "1-kun",
    why: `Fayl muhrlangan va qulflangan, ${AUTO_RELEASE_HOURS} soatda pul o‘zi o‘tadi. Portfolio: isbotli jarayon kartasi.`,
  },
];

function Lock({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className="shrink-0">
      <rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="currentColor" />
      <path d="M5.3 7V5.3a2.7 2.7 0 0 1 5.4 0V7" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** "2–4-kun": Bodoni's hairline dashes vanish at this size, so the dashes are set in the UI font. */
function Day({ days }: { days: Step["days"] }) {
  const [from, to] = days;
  return (
    <p className="flex items-baseline gap-1 leading-none [font-variant-numeric:lining-nums]">
      <span className="display text-[30px]">{from}</span>
      {to !== undefined && (
        <>
          <span className="text-[18px] text-muted">–</span>
          <span className="display text-[30px]">{to}</span>
        </>
      )}
      <span className="text-[13px] font-semibold text-muted">-kun</span>
    </p>
  );
}

function ActorTag({ a }: { a: Actor }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold leading-tight">
      <span className={cn("h-2 w-2 shrink-0 rounded-full", ACTOR[a].dot)} aria-hidden />
      {ACTOR[a].label}
    </span>
  );
}

export function ProcessMap() {
  return (
    <section id="jarayon" aria-labelledby="jarayon-title" className="pattern-paper scroll-mt-16 border-t border-rule">
      <Wrap className="py-16 sm:py-24">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end lg:gap-14">
          <div>
            <p className="label text-accent!">Moda jarayonida ANDOZA</p>
            <h2 id="jarayon-title" className="display mt-3 text-[40px] leading-[1.02] sm:text-[56px]">
              G‘oyadan javongacha: <em className="font-normal">qaysi kuni, kim, nima</em>
            </h2>
          </div>
          <div className="grid gap-3 lg:justify-self-end">
            <p className="max-w-md text-[15.5px] leading-relaxed text-muted">
              Misol: fabrikaning 500 donalik yozgi ko‘ylak buyurtmasi, 45 kun. Har bosqichda kim ishlaydi, ANDOZA nima beradi va qaysi fayl qoladi.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {(Object.keys(ACTOR) as Actor[]).map((a) => (
                <ActorTag key={a} a={a} />
              ))}
            </div>
          </div>
        </div>

        <p className="mt-8 font-mono text-[10.5px] text-muted xl:hidden" aria-hidden>
          7 bosqich · yonga suring →
        </p>
        {/* the timeline scrolls inside its own box below 1280 px; the page itself never scrolls sideways */}
        <div
          className="-mx-4 mt-3 overflow-x-auto px-4 pb-3 xl:mt-10 [scrollbar-width:thin] snap-x snap-proximity"
          role="region"
          aria-label="Ishlab chiqarish jarayoni: 7 bosqich"
          tabIndex={0}
        >
          <div className="min-w-[1180px]">
            <ol className="grid grid-cols-7 grid-rows-[repeat(6,auto)] gap-x-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="row-span-6 grid snap-start scroll-ml-4 grid-rows-subgrid gap-y-3">
                  {/* rail: node + seam to the next step */}
                  <div className="relative flex h-8 items-center">
                    {i < STEPS.length - 1 && <span className="absolute left-8 -right-3 top-1/2 border-t-[1.5px] border-dashed border-ink/30" aria-hidden />}
                    <span className="relative grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-ink bg-paper font-mono text-[11px] font-semibold">
                      0{i + 1}
                    </span>
                  </div>
                  <Day days={s.days} />
                  <h3 className="text-[15.5px] font-semibold leading-snug">{s.title}</h3>
                  <div className="grid content-start gap-1">
                    {s.who.map((a) => (
                      <ActorTag key={a} a={a} />
                    ))}
                  </div>
                  <div className="rounded-xl border border-rule bg-sheet p-3">
                    <p className="label">ANDOZA beradi</p>
                    <p className="mt-1.5 text-[13px] leading-snug text-muted">
                      <b className="font-semibold text-ink">{s.tool}</b>: {s.gives}
                    </p>
                  </div>
                  <p className="grid content-start gap-0.5 font-mono text-[10.5px] leading-snug text-muted">
                    {s.stages.length ? (
                      s.stages.map((t) => (
                        <span key={t}>
                          <span className="text-ink">{STAGE_FORMATS[t]}</span> · {STAGE_LABEL[t]}
                        </span>
                      ))
                    ) : (
                      <span>
                        <span className="text-ink">{s.files}</span> · ochilgan fayllar
                      </span>
                    )}
                  </p>
                </li>
              ))}
            </ol>

            {/* money under the same 7 columns: escrow 30 / 40 / 30 */}
            <p className="label mt-7">Pul oqimi · escrow {MILESTONE_PLAN.map((m) => m.pct).join("/")}</p>
            <div className="mt-2.5 grid grid-cols-7 gap-x-3 font-mono text-[11px] font-semibold leading-tight">
              <span className="flex items-center gap-1.5 rounded-md border border-dashed border-ink/40 px-2.5 py-2 text-ink">
                <Lock /> 100% escrow’ga
              </span>
              {[
                { m: M1, span: "" },
                { m: M2, span: "col-span-2" },
                { m: M3, span: "" },
              ].map(({ m, span }) =>
                m ? (
                  <span key={m.order} className={cn("tape flex h-auto! items-end justify-between gap-2 px-2.5 pb-1.5 pt-5", span)}>
                    <span className="truncate">{m.title}</span>
                    <span>{m.pct}% ✓</span>
                  </span>
                ) : null,
              )}
              <span className="col-span-2 flex items-center rounded-md border border-rule bg-sheet px-2.5 py-2 font-normal text-muted">
                Bitim yopildi · fayllar ochiq · sharh
              </span>
            </div>
          </div>
        </div>
        <p className="mt-3 max-w-4xl text-[13px] leading-relaxed text-muted">
          Har bosqich: fayl topshiriladi → SHA-256 muhr → qulf → qabul qilinsa yoki {AUTO_RELEASE_HOURS} soat javob bo‘lmasa, pul dizaynerga o‘tadi. Komissiya{" "}
          {STANDARD_FEE_PCT}% yoki {REDUCED_FEE_PCT}% dizaynerdan, to‘lov paytida; buyurtmachi 0%.
        </p>

        {/* who presses the button first */}
        <div className="mt-14 border-t-2 border-ink pt-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="label text-accent!">Kim birinchi bosadi?</p>
              <p className="display mt-2 text-[28px] leading-tight sm:text-[34px]">
                «Hozir kerak» <em className="font-normal">lahzasi</em>
              </p>
            </div>
            <Link href="/texnologiya" className="text-[13.5px] font-semibold text-accent">
              Texnik tafsilot: ma’lumot, AI va MVP chegarasi →
            </Link>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FIRST.map((p) => (
              <article key={p.who} className="grid content-start gap-3 rounded-2xl border border-rule bg-sheet p-4 sm:p-5">
                <div className="grid gap-0.5">
                  <ActorTag a={p.side} />
                  <p className="display text-[22px] leading-tight">{p.who}</p>
                  <p className="font-mono text-[10.5px] text-muted">{p.example}</p>
                </div>
                <p className="text-[13.5px] leading-snug">
                  <span className="label mb-1 block">Lahza</span>
                  {p.moment}
                </p>
                <p className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                  <span className="inline-flex h-7 items-center rounded-full bg-ink px-3 font-semibold text-sheet">{p.button}</span>
                  <span className="font-mono text-[10.5px] text-muted">{p.day}</span>
                </p>
                <p className="text-[13px] leading-snug text-muted">{p.why}</p>
              </article>
            ))}
          </div>
        </div>
      </Wrap>
    </section>
  );
}
