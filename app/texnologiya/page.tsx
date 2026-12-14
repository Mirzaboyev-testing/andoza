import type { Metadata } from "next";
import { TechView } from "@/components/landing/tech-view";

// Public page (outside the (app) login gate, like / and /login): data flows, where the AI is,
// MVP limits and running cost, for judges and technical partners.

export const metadata: Metadata = {
  title: "Texnologiya: ma’lumot, AI va arxitektura",
  description:
    "ANDOZA ichidan: bir jumladan buyurtma, eskizdan tech pack va escrow bitimi kirish → ishlov → natija ko‘rinishida. AI qayerda, MVP chegaralari va xarajat.",
};

export default function TexnologiyaPage() {
  return <TechView />;
}
