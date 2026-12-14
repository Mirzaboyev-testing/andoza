"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useRole } from "@/lib/session";
import { getCompany } from "@/lib/queries";
import { todayIso } from "@/lib/ai/draft";
import { PageHeader } from "@/components/ui/primitives";
import { SmartBrief } from "./smart-brief";

// /briefs/new — Aqlli brief (companies only). `?text=` prefills the sentence.

export function NewBriefView() {
  const user = useRole("company");
  const sp = useSearchParams();
  const db = useDB();
  const [today] = useState(() => todayIso());
  if (!user) return null;
  const initialText = (sp.get("text") ?? "").slice(0, 600);
  const company = getCompany(user.id, db);

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Aqlli buyurtma · AI"
        title={
          <>
            Bir jumla yozing.
            <br className="hidden sm:block" /> <em className="italic text-accent">Qolganini AI to‘ldiradi.</em>
          </>
        }
        description="Kategoriya, mato, muddat, byudjet va kerakli ko‘nikmalarni AI aniqlaydi. Siz tekshirasiz, mos dizaynerlar moslik foizi bilan chiqadi."
        actions={
          <Link href="/ai" className="text-[13.5px] font-semibold text-accent underline-offset-4 hover:underline">
            Eskiz bormi? AI studiyada tech pack qiling →
          </Link>
        }
      />
      <SmartBrief key={initialText} companyName={company?.user.name ?? user.name} today={today} initialText={initialText} />
    </div>
  );
}
