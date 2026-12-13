import { mutate, newId, nowIso } from "@/lib/db";
import { currentUserSync } from "@/lib/session";

/** Add or remove a designer from the signed-in customer's shortlist. */
export async function toggleSavedDesigner(designerId: string): Promise<{ ok: boolean; saved?: boolean; message: string }> {
  const me = currentUserSync();
  if (!me || me.role !== "company") return { ok: false, message: "Saqlash faqat buyurtmachilar uchun" };
  return mutate((db) => {
    const list = (db.saved ??= []);
    const i = list.findIndex((s) => s.userId === me.id && s.designerId === designerId);
    if (i >= 0) {
      list.splice(i, 1);
      return { ok: true, saved: false, message: "Saqlanganlardan olib tashlandi" };
    }
    list.push({ id: newId("sv"), userId: me.id, designerId, createdAt: nowIso() });
    return { ok: true, saved: true, message: "Dizayner saqlandi" };
  });
}
