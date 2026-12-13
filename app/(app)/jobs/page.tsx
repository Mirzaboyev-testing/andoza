import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { JobsView } from "./jobs-view";

export const metadata: Metadata = { title: "Karyera" };

export default function JobsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <JobsView />
    </Suspense>
  );
}
