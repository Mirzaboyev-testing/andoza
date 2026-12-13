import type { Metadata } from "next";
import { NewProductView } from "./new-product-view";

export const metadata: Metadata = { title: "Mahsulot qo‘shish" };

export default function NewProductPage() {
  return <NewProductView />;
}
