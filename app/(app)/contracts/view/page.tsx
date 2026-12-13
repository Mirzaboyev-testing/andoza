import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { ContractView } from "./contract-view";

export const metadata: Metadata = { title: "Shartnoma" };

export default function ContractPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ContractView />
    </Suspense>
  );
}
