import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { ProcessCardView } from "./project-view";

export const metadata: Metadata = { title: "Jarayon kartasi" };

export default function ProcessCardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProcessCardView />
    </Suspense>
  );
}
