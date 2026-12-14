import type { Metadata } from "next";
import { DemoView } from "./demo-view";

// Public guided tour (outside the app gate, like / and /login): six steps, each opens
// the exact page as the right demo persona via /login?as=…&next=….

export const metadata: Metadata = {
  title: "60 soniyada ANDOZA",
  description: "Olti qadamli demo: bir jumladan buyurtma, arizalarni solishtirish, escrow, muhrlangan fayl va 72 soat qoidasi. Parolsiz, demo personalar bilan.",
};

export default function DemoPage() {
  return <DemoView />;
}
