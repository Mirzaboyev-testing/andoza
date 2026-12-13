"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/session";

// /portfolio has no page of its own: designers land on their profile, customers on the catalog.
export default function PortfolioIndex() {
  const user = useUser();
  const router = useRouter();
  useEffect(() => {
    router.replace(user.role === "designer" ? `/designers/view?slug=${user.slug}` : "/designers");
  }, [user, router]);
  return null;
}
