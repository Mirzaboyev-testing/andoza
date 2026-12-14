import type { Metadata } from "next";
import { NotFoundView } from "@/components/ui/page-states";

// Unmatched URLs (static export → out/404.html). Server Component: Next ships the
// root not-found with every page, so it stays free of client code.

export const metadata: Metadata = { title: "Sahifa topilmadi" };

export default function NotFound() {
  return (
    <main
      className="mx-auto grid min-h-screen w-full max-w-2xl content-center py-16"
      style={{ paddingLeft: "max(16px, env(safe-area-inset-left, 0px))", paddingRight: "max(16px, env(safe-area-inset-right, 0px))" }}
    >
      <NotFoundView text="Havola eskirgan yoki bunday sahifa yo‘q." href="/" cta="Bosh sahifaga" />
    </main>
  );
}
