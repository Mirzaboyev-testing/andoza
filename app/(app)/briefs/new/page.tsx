import { Suspense } from "react";
import type { Metadata } from "next";
import { PageLoading } from "@/components/ui/page-states";
import { NewBriefView } from "@/components/brief/new-brief-view";

export const metadata: Metadata = { title: "Aqlli buyurtma" };

export default function NewBriefPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewBriefView />
    </Suspense>
  );
}
