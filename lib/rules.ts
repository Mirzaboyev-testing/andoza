import type { ApplicantStage, DB, ExperienceKind, IpOwner, Level, Review } from "./types";

// Platform rules shared by every module. Change them here, not in components.

/** Brief proposal cap (Coroflot "5 replies" idea): the 6th designer can't propose. */
export const PROPOSAL_LIMIT = 5;

/** Applications that take one of the PROPOSAL_LIMIT slots: a rejected one frees its slot. */
export function activeProposals<T extends { briefId: string; status: string }>(proposals: readonly T[], briefId: string): T[] {
  return proposals.filter((p) => p.briefId === briefId && p.status !== "rejected");
}

/**
 * If the customer neither approves nor returns a submitted milestone within this
 * time, the money is released to the designer automatically (Fiverr: 3 days).
 */
export const AUTO_RELEASE_HOURS = 72;

export const IP_OWNER_LABEL: Record<IpOwner, string> = {
  buyurtmachi: "To‘liq to‘lovdan keyin buyurtmachiga o‘tadi",
  dizayner: "Dizaynerda qoladi, buyurtmachi tijorat litsenziyasini oladi",
};

/** What each career level unlocks (shown on the career page and profile). */
export const LEVEL_PERKS: Record<Level, string> = {
  talaba: "Komissiya 5%, oyiga 1 ta bepul mentor ko‘rigi",
  junior: "Komissiya 5% (standart 7%), mahorat sinovlari",
  middle: "Komissiya 7% (takroriy mijoz bilan 5%), buyurtmalarda yuqoriroq o‘rin",
  senior: "Mentor bo‘lish, fabrika loyihalariga birinchi taklif",
  "art-direktor": "Jamoa loyihalari va kolleksiya rahbarligi",
};

/** Reviews written by customers about designers (old data has no author). */
export function isAboutDesigner(r: Review): boolean {
  return (r.author ?? "company") === "company";
}

/** Reviews written by designers about customers. */
export function isAboutCompany(r: Review): boolean {
  return r.author === "designer";
}

export function addHours(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3_600_000).toISOString();
}


/* ---------------- Business model: who pays what ---------------- */

/**
 * Customers (factories, brands, shops, private clients) pay 0%: posting a brief,
 * seeing applicants and hiring are free, and they pay exactly the agreed price.
 * The platform keeps a commission from the designer when a payout is released
 * (Upwork model), so we only earn when the designer earns.
 */
export const CUSTOMER_FEE_PCT = 0;
export const STANDARD_FEE_PCT = 7;
/** repeat customer, or a talaba / junior designer */
export const REDUCED_FEE_PCT = 5;
/** shop: share of a sold license kept by the platform (paid by the selling designer) */
export const SHOP_FEE_PCT = 10;

export type FeeReason = "standart" | "takroriy" | "yangi";

export const FEE_REASON_LABEL: Record<FeeReason, string> = {
  standart: "Standart komissiya",
  takroriy: "Takroriy mijoz: komissiya kamaydi",
  yangi: "Talaba va junior uchun kamaytirilgan",
};

/** Has this designer already worked with this customer (finished contract or review)? */
export function isRepeatCustomer(designerId: string, companyId: string, db: DB, excludeContractId?: string): boolean {
  return (
    db.contracts.some((c) => c.designerId === designerId && c.companyId === companyId && c.id !== excludeContractId && c.status === "completed") ||
    db.reviews.some((r) => r.designerId === designerId && r.companyId === companyId && r.contractId !== excludeContractId)
  );
}

/** Commission for a designer–customer pair (used when a contract starts). */
export function feeFor(designerId: string, companyId: string, db: DB, excludeContractId?: string): { pct: number; reason: FeeReason } {
  if (isRepeatCustomer(designerId, companyId, db, excludeContractId)) return { pct: REDUCED_FEE_PCT, reason: "takroriy" };
  const level = db.designers.find((d) => d.userId === designerId)?.level;
  if (level === "talaba" || level === "junior") return { pct: REDUCED_FEE_PCT, reason: "yangi" };
  return { pct: STANDARD_FEE_PCT, reason: "standart" };
}

/** Commission of a contract: the locked value, or computed for old data. */
export function contractFeePct(contract: { id: string; designerId: string; companyId: string; feePct?: number }, db: DB): number {
  return contract.feePct ?? feeFor(contract.designerId, contract.companyId, db, contract.id).pct;
}

/** Split a payout: what the platform keeps and what reaches the designer. */
export function splitPayout(amount: number, pct: number): { fee: number; net: number } {
  const fee = Math.round((amount * pct) / 100);
  return { fee, net: amount - fee };
}

/** Other revenue lines (all paid by designers or optional; customers stay free). */
export const REVENUE_STREAMS: { title: string; price: string; text: string; who: string; live?: boolean }[] = [
  { title: "Bitimdan komissiya", price: "5–7%", who: "Dizayner, to‘lov olganda", text: "Faqat pul dizaynerga o‘tganda ushlanadi. Takroriy mijoz, talaba va junior uchun 5%.", live: true },
  { title: "Do‘kondan ulush", price: `${SHOP_FEE_PCT}%`, who: "Sotuvchi dizayner", text: "Tayyor andoza, print va tech pack shabloni sotilganda.", live: true },
  { title: "Dizayner Pro", price: "49 000 so‘m/oy", who: "Ixtiyoriy obuna", text: "Profil statistikasi, cheksiz jarayon kartasi, AI portfolio yordamchisi, arizada «Pro» belgisi." },
  { title: "Ishni ko‘tarish", price: "15 000 so‘m/7 kun", who: "Ixtiyoriy", text: "Ish «Ishlar» lentasi va qidiruvda yuqorida, «Ko‘tarilgan» belgisi bilan ko‘rinadi." },
  { title: "Sertifikat sinovi", price: "39 000 so‘m", who: "Ixtiyoriy", text: "Mahorat sinovi va tekshirilgan sertifikat. Darslarning o‘zi bepul." },
];

/* ---------------- Hiring pipeline ---------------- */

export const APPLICANT_STAGES: ApplicantStage[] = ["yangi", "korildi", "saralangan", "intervyu"];

export const APPLICANT_STAGE_LABEL: Record<ApplicantStage, string> = {
  yangi: "Yangi",
  korildi: "Ko‘rildi",
  saralangan: "Saralangan",
  intervyu: "Intervyu",
};

/** Max applicants in the side-by-side compare view. */
export const COMPARE_LIMIT = 3;

export const EXPERIENCE_KIND_LABEL: Record<ExperienceKind, string> = {
  ish: "Ish tajribasi",
  talim: "Ta’lim",
  sertifikat: "Sertifikat",
  tanlov: "Tanlov va mukofot",
};
