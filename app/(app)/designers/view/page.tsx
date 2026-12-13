import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { DesignerProfileView } from "./designer-view";

export const metadata: Metadata = { title: "Dizayner" };

export default function DesignerProfilePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <DesignerProfileView />
    </Suspense>
  );
}
