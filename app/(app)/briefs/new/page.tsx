import type { Metadata } from "next";
import { requireRole } from "@/lib/session";
import { getCompany } from "@/lib/queries";
import { todayIso } from "@/lib/ai/draft";
import { PageHeader } from "@/components/ui/primitives";
import { SmartBrief } from "@/components/brief/smart-brief";

export const metadata: Metadata = { title: "Aqlli brief" };

export default async function NewBriefPage(props: PageProps<"/briefs/new">) {
  const user = await requireRole("company");
  const sp = await props.searchParams;
  const initialText = typeof sp.text === "string" ? sp.text.slice(0, 600) : "";
  const company = getCompany(user.id);

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Aqlli brief · AI"
        title={
          <>
            Bir jumla yozing.
            <br className="hidden sm:block" /> <em className="italic text-accent">Qolganini AI to‘ldiradi.</em>
          </>
        }
        description="Kategoriya, mato, muddat, byudjet va kerakli ko‘nikmalarni AI aniqlaydi. Siz tekshirasiz, mos dizaynerlar foiz bilan chiqadi."
      />
      <SmartBrief companyName={company?.user.name ?? user.name} today={todayIso()} initialText={initialText} />
    </div>
  );
}
