import type { Metadata } from "next";
import { ContractsView } from "./contracts-view";

export const metadata: Metadata = { title: "Shartnomalar" };

export default function ContractsPage() {
  return <ContractsView />;
}
