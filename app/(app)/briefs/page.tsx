import { Suspense } from "react";
import type { Metadata } from "next";
import { PageLoading } from "@/components/ui/page-states";
import { BriefsView } from "@/components/brief/briefs-view";

export const metadata: Metadata = { title: "Buyurtmalar" };

export default function BriefsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <BriefsView />
    </Suspense>
  );
}
