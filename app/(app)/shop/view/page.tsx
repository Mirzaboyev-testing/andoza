import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { ProductView } from "./product-view";

export const metadata: Metadata = { title: "Mahsulot" };

export default function ProductPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProductView />
    </Suspense>
  );
}
