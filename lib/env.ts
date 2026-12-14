// Base path of the deployed site ("" locally, "/andoza" on GitHub Pages).
// next/link and router.push add it automatically; use withBase() only for
// window.location and raw URLs.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function withBase(path: string): string {
  return `${BASE_PATH}${path}`;
}

/** True on the dev preview (/andoza/dev/). */
export const IS_DEV_SITE = BASE_PATH.endsWith("/dev");

/**
 * localStorage namespace: "andoza" on the main site, "andoza/dev" on the dev preview,
 * so testing on dev never touches the main demo data (same github.io origin).
 */
export const STORAGE_NS = `andoza${BASE_PATH.replace(/^\/[^/]+/, "")}`;

/** Browser-tab title for client-rendered pages: "X · ANDOZA" (or "X · ANDOZA dev" on the dev preview). */
export function pageTitle(title: string): string {
  return `${title} · ${IS_DEV_SITE ? "ANDOZA dev" : "ANDOZA"}`;
}
