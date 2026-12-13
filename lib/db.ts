import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DB } from "./types";
import { buildSeed } from "./seed";

// Local JSON database for the hackathon MVP (data/db.json).
// Every call reads the file fresh, so route handlers, server actions and pages
// always agree. mutate() is a synchronous read-modify-write, which is atomic
// inside one Node process. Swap this module for Supabase later; the API stays.

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function ensure(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 1));
  }
}

export function readDB(): DB {
  ensure();
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as DB;
}

function writeDB(db: DB): void {
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
  fs.renameSync(tmp, DB_FILE);
}

/** Synchronous read-modify-write. Return anything you need from the callback. */
export function mutate<T>(fn: (db: DB) => T): T {
  const db = readDB();
  const result = fn(db);
  writeDB(db);
  return result;
}

/** Drop all data and re-seed (used by the "Demo’ni qayta boshlash" button). */
export function resetDB(): void {
  ensure();
  writeDB(buildSeed());
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(5).toString("hex")}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
