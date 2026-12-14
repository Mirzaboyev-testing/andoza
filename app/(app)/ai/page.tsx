import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { AiView } from "./ai-view";

export const metadata: Metadata = { title: "AI studiya" };

export default function AiPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AiView />
    </Suspense>
  );
}
