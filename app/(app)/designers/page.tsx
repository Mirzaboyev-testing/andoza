import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { DesignersView } from "./designers-view";

export const metadata: Metadata = { title: "Dizaynerlar" };

export default function DesignersPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <DesignersView />
    </Suspense>
  );
}
