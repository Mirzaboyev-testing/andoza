import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { CompanyProfileView } from "./company-view";

export const metadata: Metadata = { title: "Buyurtmachi" };

export default function CompanyProfilePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CompanyProfileView />
    </Suspense>
  );
}
