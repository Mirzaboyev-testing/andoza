import { mutate, newId, nowIso } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { saveUpload } from "@/lib/uploads";
import { LICENSE_LABEL } from "@/lib/labels";
import { daysLeft, som } from "@/lib/format";
import { SHOP_FEE_PCT, splitPayout } from "@/lib/rules";
import type { ActionResult, ArtVariant, License, Product, ProductType } from "@/lib/types";

// Do‘kon: buy a license and add a product. A customer pays from the same demo
// balance as escrow; a designer buying a file has no wallet (demo payment).

const LICENSES: License[] = ["shaxsiy", "tijorat", "eksklyuziv"];
const TYPES: ProductType[] = ["andoza", "print", "techpack-shablon", "kapsula", "3d"];
const COVERS: ArtVariant[] = ["studio", "ikat", "ikatDress", "pleat", "weave", "paper", "silk", "knit", "look", "linen", "denim", "trio"];
const FORMATS = ["PDF", "DXF", "AI", "SVG", "PNG", "TIFF", "XLSX", "ZPRJ", "OBJ", "DST", "Tayyor kiyim"];

function money(v: FormDataEntryValue | null): number | undefined {
  const n = Number(String(v ?? "").replace(/[\s ,._]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
}

export async function buyProduct(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Avval tizimga kiring", redirectTo: "/login" };

  const productId = String(formData.get("productId") ?? "");
  const license = String(formData.get("license") ?? "") as License;
  if (!LICENSES.includes(license)) return { ok: false, message: "Litsenziyani tanlang" };

  const result = mutate((db): ActionResult => {
    const product = db.products.find((p) => p.id === productId);
    if (!product) return { ok: false, message: "Mahsulot topilmadi" };
    if (product.designerId === user.id) return { ok: false, message: "O‘z mahsulotingizni sotib ololmaysiz" };
    if (product.exclusiveSold) return { ok: false, message: "Eksklyuziv huquq allaqachon sotilgan" };
    if (product.preorder && daysLeft(product.preorder.endsAt) <= 0) return { ok: false, message: "Oldindan buyurtma muddati tugagan" };
    const price = product.prices[license];
    if (!price) return { ok: false, message: "Bu litsenziya taklif qilinmaydi" };
    if (db.orders.some((o) => o.productId === product.id && o.buyerId === user.id && o.license === license)) {
      return { ok: false, message: "Bu litsenziya sizda allaqachon bor" };
    }
    // customer wallet (same balance escrow uses); checked before anything changes
    if (user.role === "company") {
      const company = db.companies.find((c) => c.userId === user.id);
      if (!company) return { ok: false, message: "Buyurtmachi profili topilmadi" };
      if (company.balance < price) return { ok: false, message: `Balans yetarli emas: yana ${som(price - company.balance)} kerak` };
      company.balance -= price;
    }

    const orderId = newId("or");
    const { fee, net } = splitPayout(price, SHOP_FEE_PCT);
    db.orders.push({ id: orderId, productId: product.id, buyerId: user.id, license, price, fee, createdAt: nowIso() });
    product.sales += 1;
    if (product.preorder) product.preorder.current += 1;
    if (license === "eksklyuziv") product.exclusiveSold = true;

    db.notifications.push({
      id: newId("n"),
      userId: product.designerId,
      text: `Sotuv: «${product.title}» · ${LICENSE_LABEL[license]} litsenziya · ${som(price)} (${user.name}). Sizga ${som(net)}, ANDOZA ulushi ${SHOP_FEE_PCT}%`,
      href: `/shop/view?id=${product.id}`,
      read: false,
      createdAt: nowIso(),
    });

    const message = product.preorder
      ? "Oldindan buyurtma qabul qilindi"
      : license === "eksklyuziv"
        ? "Eksklyuziv huquq sizniki. Dizayn do‘kondan olindi"
        : `${LICENSE_LABEL[license]} litsenziya sizniki`;
    return { ok: true, message, data: { orderId } };
  });

  return result;
}

export async function createProduct(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Avval tizimga kiring", redirectTo: "/login" };
  if (user.role !== "designer") return { ok: false, message: "Mahsulotni faqat dizayner qo‘sha oladi" };

  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "") as ProductType;
  const description = String(formData.get("description") ?? "").trim();
  const sizes = String(formData.get("sizes") ?? "").trim();
  const cover = String(formData.get("cover") ?? "") as ArtVariant;
  const formats = formData
    .getAll("formats")
    .map(String)
    .filter((f) => FORMATS.includes(f));

  if (title.length < 3) return { ok: false, message: "Nomini yozing (kamida 3 harf)" };
  if (!TYPES.includes(type)) return { ok: false, message: "Mahsulot turini tanlang" };
  if (description.length < 10) return { ok: false, message: "Tavsifni biroz batafsil yozing" };
  if (!formats.length) return { ok: false, message: "Kamida bitta formatni belgilang" };

  const prices: Product["prices"] = {};
  for (const l of LICENSES) {
    const v = money(formData.get(`price_${l}`));
    if (v) prices[l] = v;
  }
  if (!Object.keys(prices).length) return { ok: false, message: "Kamida bitta litsenziya narxini kiriting" };

  let preorder: Product["preorder"];
  if (formData.get("preorder") === "on") {
    const target = Math.round(Number(formData.get("target")));
    const endsAt = String(formData.get("endsAt") ?? "");
    if (!Number.isFinite(target) || target < 1) return { ok: false, message: "Oldindan buyurtma maqsadini kiriting" };
    const end = new Date(endsAt);
    if (Number.isNaN(end.getTime()) || end.getTime() < Date.now()) return { ok: false, message: "Tugash sanasi kelajakda bo‘lsin" };
    preorder = { target, current: 0, endsAt };
  }

  let file: Awaited<ReturnType<typeof saveUpload>> = null;
  try {
    const raw = formData.get("file");
    // keep the file as sold: no image downscaling (the buyer downloads it under its own name)
    file = await saveUpload(raw instanceof File ? raw : null, { original: true });
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Faylni saqlab bo‘lmadi" };
  }

  const id = mutate((db) => {
    const pid = newId("pd");
    db.products.push({
      id: pid,
      designerId: user.id,
      title,
      type,
      description,
      formats,
      sizes: sizes || undefined,
      prices,
      cover: COVERS.includes(cover) ? cover : "paper",
      sales: 0,
      rating: 0,
      preorder,
      fileUrl: file?.url || undefined,
      fileName: file?.name,
      sha256: file?.sha256,
      createdAt: nowIso(),
    });
    return pid;
  });

  return { ok: true, message: "Mahsulot do‘konga qo‘shildi", redirectTo: `/shop/view?id=${id}` };
}

