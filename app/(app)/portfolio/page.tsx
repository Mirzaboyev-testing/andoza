import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";

// /portfolio has no page of its own: designers land on their profile, companies on the catalog.
export default async function PortfolioIndex() {
  const user = await requireUser();
  redirect(user.role === "designer" ? `/designers/${user.slug}` : "/designers");
}
