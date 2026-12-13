import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// File uploads for the MVP: stored in data/uploads, served by /api/files/[name].
// Every saved file gets a SHA-256 — that hash + timestamp is the Mualliflik muhri.

export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface SavedFile {
  url: string; // /api/files/<name>
  name: string; // original file name
  type: string; // mime type
  size: number;
  sha256: string;
}

/** Save a File from FormData. Returns null when no file was chosen. Throws on oversize. */
export async function saveUpload(file: File | null | undefined): Promise<SavedFile | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Fayl 10 MB dan katta");
  const buf = Buffer.from(await file.arrayBuffer());
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const ext = path.extname(file.name).toLowerCase().replace(/[^a-z0-9.]/g, "").slice(0, 8);
  const stored = `${sha256.slice(0, 16)}${ext}`;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, stored), buf);
  return { url: `/api/files/${stored}`, name: file.name, type: file.type || "application/octet-stream", size: file.size, sha256 };
}

export { isImage } from "./format";
