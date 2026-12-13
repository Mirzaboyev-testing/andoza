import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ToastProvider } from "@/components/ui/toast";
// Self-hosted fonts (work offline at the hackathon venue)
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bodoni-moda/opsz-italic.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ANDOZA", template: "%s · ANDOZA" },
  description: "Fashion dizaynerlar uchun platforma: isbotlangan portfolio, buyurtma, do‘kon va karyera.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = (await cookies()).get("andoza_theme")?.value;
  return (
    <html lang="uz" data-theme={theme === "dark" || theme === "light" ? theme : undefined} className="h-full">
      <body className="min-h-full">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
