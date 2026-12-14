// Short "what / who / where" block above the /grading table. Server-safe.

const POINTS = [
  {
    k: "Nima bu",
    title: "Bitta andozadan butun qator",
    text: "Grading — asosiy o‘lcham (M, 46 yoki 104) andozasini qolgan o‘lchamlarga ko‘paytirish qoidasi. Har bir o‘lchov nuqtasiga (POM) qadam beriladi: ko‘krak aylanasi +4 sm, uzunlik +1 sm.",
  },
  {
    k: "Kim ishlatadi",
    title: "Konstruktor va fabrika texnologi",
    text: "Konstruktor andozani shu qoidalar bo‘yicha kattalashtiradi. Texnolog kesishdan oldin va namunani o‘lchaganda har qiymatni dopusk (±) bilan solishtiradi.",
  },
  {
    k: "Qayerga ketadi",
    title: "«Tech pack + andoza» bosqichi",
    text: "Tayyor jadval shartnomaning ikkinchi bosqichiga DXF/PDF andoza bilan birga topshiriladi: «POM: o‘lcham jadvali» va «grading S–XL» bandlari shu.",
  },
] as const;

export function GradingExplainer() {
  return (
    <section aria-label="Grading haqida" className="grid gap-3 sm:grid-cols-3 print:hidden">
      {POINTS.map((p, i) => (
        <div key={p.k} className="rounded-2xl border border-rule bg-sheet p-4">
          <p className="label">
            <span className="text-accent">0{i + 1}</span> · {p.k}
          </p>
          <h2 className="display mt-2 text-[19px] leading-snug">{p.title}</h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{p.text}</p>
        </div>
      ))}
    </section>
  );
}
