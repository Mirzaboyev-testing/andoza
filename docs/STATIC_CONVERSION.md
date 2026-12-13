# Static (GitHub Pages) conversion — recipe for module agents

GitHub Pages serves static files only, so the app now runs entirely in the browser:
`output: "export"`, `trailingSlash: true`, `basePath: "/andoza"` on Pages. No server
actions, cookies, route handlers, `next/headers`, `next/cache`, or `notFound()`.
The full-stack version is preserved on the git branch `server-version`.

## Already converted by the lead (read-only for you)

- `lib/db.ts` — browser store saved to localStorage. Same `readDB()`, `mutate()`, `newId()`, `nowIso()`, `resetDB()`; **new `useDB()` hook**. No `server-only`.
- `lib/session.ts` — session in localStorage. `getCurrentUser()` is still `async` (use it in actions). **`requireUser` / `requireRole` are gone** → in views use `useUser()` (the app layout only renders pages for a signed-in user) and `const user = useRole("designer"); if (!user) return null;`. Outside `(app)` use `useSessionUser()` (`undefined` before hydration, `null` signed out).
- `lib/uploads.ts` — `saveUpload(file)` runs in the browser, same return shape; `url` is a `data:` URL or `""` when the file is too big to keep (hash still works) → store `fileUrl: saved.url || undefined`. `isImage` re-exported.
- `lib/sha256.ts` (moved from components/portfolio; that path re-exports it), `lib/env.ts` (`withBase()` — only for `window.location`/raw URLs; `next/link` and `router.push` add the base path themselves).
- Routes: dynamic folders became static `view` folders with query params. **All template hrefs were rewritten already**: `/designers/view?slug=…`, `/portfolio/view?id=…`, `/briefs/view?id=…`, `/contracts/view?id=…`, `/shop/view?id=…`. Double-check yours (`router.push`, `redirectTo`, extra params must use `&`, never a second `?`).
- `components/ui/page-states.tsx` — `PageLoading` (Suspense fallback) and `NotFoundView` (replaces `notFound()`).
- `ActionForm` API unchanged (no `router.refresh()` any more — the store re-renders subscribers).
- Done examples to copy: `app/(app)/dashboard/page.tsx` + `dashboard-view.tsx`, `app/login/page.tsx` + `login-view.tsx`, `app/(app)/layout.tsx`.

## Page recipe

1. `page.tsx` stays a tiny **server** component: static `export const metadata = { title: "…" }` and
   ```tsx
   export default function Page() {
     return <Suspense fallback={<PageLoading />}><BriefView /></Suspense>;
   }
   ```
   (Suspense is required when the view calls `useSearchParams()`.) Remove `generateMetadata`, `export const dynamic`, `PageProps`, `params`.
2. Move the body into a sibling client file (e.g. `brief-view.tsx`, first line `"use client";`):
   - `await props.params` / `await props.searchParams` → `const sp = useSearchParams(); const id = sp.get("id") ?? "";`
   - `await requireUser()` → `useUser()`; `await requireRole(r)` → `useRole(r)` + `if (!user) return null;`
   - top-level `readDB()` → `useDB()` (keep passing `db` down; nested helpers may still call `readDB()`).
   - drop every `async`/`await` in components; `notFound()` → `return <NotFoundView … />`.
   - dynamic document title → render `<title>{`${x} · ANDOZA`}</title>` inside the view.
   - call all hooks before any early `return`.
3. Server components under `components/**` that read the DB must become client components (`"use client"` + `useDB()`), or receive data as props from a client view.

## Action recipe (`lib/actions/<module>.ts`)

- Remove `"use server"`, `import "server-only"`, and imports from `next/cache`, `next/headers`, `next/navigation`.
- Delete every `revalidatePath(…)`. Replace `redirect(x)` with `return { ok: true, message, redirectTo: x }`.
- Keep the role/party checks with `await getCurrentUser()` — the demo logic still depends on them.
- Everything else (mutate, notifications, money math) stays as is.

## Rules

- Touch only the files your module owned before. The lead owns everything listed above.
- No dev server is running and none is needed. Verify with `npx tsc --noEmit -p .` (fix every error in your files; ignore others) and `npx eslint <your files>`. Do not run `next build`, `npm install`, or browser tools — the lead builds and clicks through.
- Report (under 200 words): files changed, anything you could not convert, anything that behaves differently now.
