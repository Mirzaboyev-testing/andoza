import type { IpOwner, Level, Review } from "./types";

// Platform rules shared by every module. Change them here, not in components.

/** Brief proposal cap (Coroflot "5 replies" idea): the 6th designer can't propose. */
export const PROPOSAL_LIMIT = 5;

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
  talaba: "Oyiga 1 ta bepul mentor ko‘rigi, «Junior uchun» brieflar",
  junior: "Birinchi 12 oy komissiya 0%, mahorat sinovlari",
  middle: "Brieflarda yuqoriroq o‘rin, xizmat paketlari",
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
