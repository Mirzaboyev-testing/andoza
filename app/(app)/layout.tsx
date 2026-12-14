"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell, ShellLoading } from "@/components/shell/app-shell";
import { useReleaseOverdue } from "@/components/deal/live";
import { UserContext, useSessionUser } from "@/lib/session";

// Every page inside (app) needs a signed-in user. The static HTML contains only
// the loading shell; the real page renders in the browser once the session is read.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const user = useSessionUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // keep the page the visitor wanted (shared link, notification) and come back to it after sign-in
    if (user === null) router.replace(`/login?mode=signin&next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [user, router, pathname]);

  if (!user) return <ShellLoading />;
  return (
    <UserContext.Provider value={user}>
      <OverdueRelease />
      <AppShell user={user}>{children}</AppShell>
    </UserContext.Provider>
  );
}

/** The 72-hour rule runs on every signed-in page, not only on /contracts (own component: it ticks every 15 s). */
function OverdueRelease() {
  useReleaseOverdue();
  return null;
}
