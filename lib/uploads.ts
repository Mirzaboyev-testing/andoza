import { sha256Hex } from "./sha256";
import { isImage } from "./format";

// File uploads for the static build. The SHA-256 of the ORIGINAL file is the
// Mualliflik muhri. To fit in browser storage, images are downscaled to a JPEG
// preview and small non-image files are kept as data URLs; large non-image files
// keep only their name and hash (the seal still works).
// { original: true } (shop files, which buyers download): never downscale; a file
// too large for browser storage keeps only its name and hash.

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_INLINE_BYTES = 400 * 1024;
const MAX_IMAGE_SIDE = 1100;

export interface SavedFile {
  /** data: URL ("" when the file was too large to keep in the browser) */
  url: string;
  name: string;
  type: string;
  size: number;
  sha256: string;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function imagePreview(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

/** Save a File from FormData. Returns null when no file was chosen. Throws on oversize. */
export async function saveUpload(file: File | string | null | undefined, opts: { original?: boolean } = {}): Promise<SavedFile | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Fayl 10 MB dan katta");
  const sha256 = await sha256Hex(await file.arrayBuffer());
  let url = "";
  try {
    if (!opts.original && isImage(file.type, file.name) && !/svg/i.test(file.type) && !/\.svg$/i.test(file.name)) {
      url = await imagePreview(file);
    } else if (file.size <= MAX_INLINE_BYTES) {
      url = await readAsDataUrl(file);
    }
  } catch {
    url = file.size <= MAX_INLINE_BYTES ? await readAsDataUrl(file) : "";
  }
  return { url, name: file.name, type: file.type || "application/octet-stream", size: file.size, sha256 };
}

export { isImage };
