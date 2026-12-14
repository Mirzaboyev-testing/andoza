import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui/toast";
import { IS_DEV_SITE, STORAGE_NS } from "@/lib/env";
// Self-hosted fonts (work offline at the hackathon venue)
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bodoni-moda/opsz-italic.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: IS_DEV_SITE ? { default: "ANDOZA dev", template: "%s · ANDOZA dev" } : { default: "ANDOZA", template: "%s · ANDOZA" },
  description: "Fashion dizaynerlar uchun platforma: isbotlangan portfolio, buyurtma, do‘kon va karyera.",
};

// Apply the saved theme before first paint (no flash). The key is per site ("andoza:theme" / "andoza/dev:theme"),
// the same one ThemeToggle writes.
const themeScript = `try{var t=localStorage.getItem(${JSON.stringify(`${STORAGE_NS}:theme`)});if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className="h-full" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <ToastProvider>{children}</ToastProvider>
        {IS_DEV_SITE && (
          <span
            className="pointer-events-none fixed bottom-[calc(84px+env(safe-area-inset-bottom,0px))] left-3 z-[95] rounded-full bg-rose px-2.5 py-1 font-mono text-[10.5px] font-semibold tracking-[0.08em] text-sheet shadow-soft lg:bottom-3"
          >
            DEV · sinov versiyasi
          </span>
        )}
      </body>
    </html>
  );
}
