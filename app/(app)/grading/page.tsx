import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { GradingView } from "./grading-view";

export const metadata: Metadata = { title: "Grading" };

export default function GradingPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <GradingView />
    </Suspense>
  );
}
