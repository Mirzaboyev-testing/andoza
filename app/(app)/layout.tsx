import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/lib/session";

// Every page inside (app) needs a signed-in user and fresh data.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
