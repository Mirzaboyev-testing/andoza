import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { BriefView } from "./brief-view";

export const metadata: Metadata = { title: "Buyurtma" };

export default function BriefPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <BriefView />
    </Suspense>
  );
}
