import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-states";
import { ShopView } from "./shop-view";

export const metadata: Metadata = { title: "Do‘kon" };

export default function ShopPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ShopView />
    </Suspense>
  );
}
