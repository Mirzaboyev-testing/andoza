// Base path of the deployed site ("" locally, "/andoza" on GitHub Pages).
// next/link and router.push add it automatically; use withBase() only for
// window.location and raw URLs.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function withBase(path: string): string {
  return `${BASE_PATH}${path}`;
}

/** Public source code of this project. */
export const REPO_URL = "https://github.com/Mirzaboyev-testing/andoza";
/** Concept guide published next to the app. */
export const GUIDE_PATH = "/qollanma.html";
