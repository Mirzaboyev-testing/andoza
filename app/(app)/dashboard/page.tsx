import type { Metadata } from "next";
import { DashboardView } from "./dashboard-view";

export const metadata: Metadata = { title: "Umumiy ko‘rinish" };

export default function DashboardPage() {
  return <DashboardView />;
}
