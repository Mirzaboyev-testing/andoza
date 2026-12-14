import type { Metadata } from "next";
import { LandingView } from "@/components/landing/landing-view";

export const metadata: Metadata = {
  title: { absolute: "ANDOZA — dizayndan daromadgacha" },
  description: "Fashion dizaynerlar uchun platforma: isbotlangan portfolio, AI buyurtma, escrow to‘lov, andoza do‘koni va karyera.",
};

export default function Landing() {
  return <LandingView />;
}
