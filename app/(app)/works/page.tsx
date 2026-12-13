import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { WorksView } from "./works-view";

export const metadata: Metadata = { title: "Ishlar" };

export default function WorksPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <WorksView />
    </Suspense>
  );
}
