"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell, ShellLoading } from "@/components/shell/app-shell";
import { UserContext, useSessionUser } from "@/lib/session";

// Every page inside (app) needs a signed-in user. The static HTML contains only
// the loading shell; the real page renders in the browser once the session is read.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const user = useSessionUser();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace("/login");
  }, [user, router]);

  if (!user) return <ShellLoading />;
  return (
    <UserContext.Provider value={user}>
      <AppShell user={user}>{children}</AppShell>
    </UserContext.Provider>
  );
}
