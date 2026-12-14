"use client";

import { useDB } from "@/lib/db";
import { useSessionUser } from "@/lib/session";
import { openBriefs, stagesOf } from "@/lib/queries";
import { COMPANY_KIND_LABEL, STAGE_ORDER } from "@/lib/labels";
import { IkatDefs } from "@/components/art/art";
import {
  ContextBand,
  DemoCta,
  Hero,
  HowItWorks,
  LandingFooter,
  LandingHeader,
  LiveCounts,
  Pillars,
  ProcessTeaser,
  ShopTeaser,
  Trust,
  type Persona,
} from "./sections";
import { Pricing } from "./pricing";
import { ProcessMap } from "./process-map";

const DESIGNER_PERSONAS = ["u_dilnoza", "u_zarina"];
const CUSTOMER_PERSONAS = ["c_bahor", "c_oydin", "c_shahlo"];

/** Public landing page (outside the app gate): reads the browser store and the session. */
export function LandingView() {
  const user = useSessionUser();
  const db = useDB();
  const users = new Map(db.users.map((u) => [u.id, u]));

  const live = db.products.filter((p) => !p.exclusiveSold);
  const counts = [
    { value: db.designers.length, label: "dizayner", hint: "jonli · bazadan" },
    { value: openBriefs(db).length, label: "ochiq buyurtma", hint: "ariza kutmoqda" },
    { value: live.length, label: "andoza va print", hint: "do‘konda" },
    { value: db.designers.reduce((s, d) => s + d.verifiedSkills.length, 0), label: "tasdiqlangan belgi", hint: "faqat isbot bilan" },
  ];

  // process-card teaser: a complete, client-approved card (prefers the seed’s Atlas trench)
  const card = db.projects
    .map((p) => ({ p, s: stagesOf(p.id, db) }))
    .filter((x) => x.s.length === STAGE_ORDER.length)
    .sort(
      (a, b) =>
        Number(b.p.id === "p_trench") - Number(a.p.id === "p_trench") ||
        Number(b.s.some((s) => s.approvedBy)) - Number(a.s.some((s) => s.approvedBy)),
    )[0];

  const bestsellers = [...live].sort((a, b) => b.sales - a.sales).slice(0, 4);

  const designers: Persona[] = DESIGNER_PERSONAS.flatMap((id) => {
    const u = users.get(id);
    const d = db.designers.find((x) => x.userId === id);
    return u && d ? [{ user: u, sub: `${d.title} · ${u.city}` }] : [];
  });
  const customers: Persona[] = CUSTOMER_PERSONAS.flatMap((id) => {
    const u = users.get(id);
    const c = db.companies.find((x) => x.userId === id);
    if (!u || !c) return [];
    const brief = db.briefs.filter((b) => b.companyId === id && b.status === "open").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    return [{ user: u, sub: `${COMPANY_KIND_LABEL[c.kind]} · ${u.city}`, detail: brief ? `«${brief.title}»` : undefined }];
  });

  return (
    <div className="min-h-screen overflow-x-clip">
      <IkatDefs />
      <LandingHeader user={user} />
      <main>
        <Hero user={user} />
        <LiveCounts items={counts} />
        <Pillars />
        {card && <ProcessTeaser project={card.p} stages={card.s} designer={users.get(card.p.designerId)} />}
        <HowItWorks />
        <ProcessMap />
        <Trust />
        <Pricing />
        <ContextBand />
        <ShopTeaser products={bestsellers} users={users} />
        <DemoCta designers={designers} customers={customers} />
      </main>
      <LandingFooter />
    </div>
  );
}
