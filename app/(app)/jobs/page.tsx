import type { Metadata } from "next";
import Link from "next/link";
import { readDB } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getDesigner, projectsOf } from "@/lib/queries";
import { JOB_TYPE_LABEL, LEVEL_LABEL, LEVEL_ORDER, LEVEL_RULE, SKILL_LABEL } from "@/lib/labels";
import { cn, dateUz, daysLeft, timeAgo } from "@/lib/format";
import type { ArtVariant, DB, Job, JobType, Skill, StageType, User } from "@/lib/types";
import { Art, StageThumb } from "@/components/art/art";
import { Avatar, Card, Chip, Empty, Stat } from "@/components/ui/primitives";
import { ApplyJob, ChallengeStart, CreateJob, JoinCompetition } from "@/components/career/career-actions";

export const metadata: Metadata = { title: "Karyera" };

const SKILL_STAGE: Partial<Record<Skill, StageType>> = {
  "tech-pack": "techpack",
  grading: "pattern",
  "andoza-dxf": "pattern",
  eskiz: "sketch",
  "clo-3d": "sample",
};
const SKILL_ART: Partial<Record<Skill, ArtVariant>> = { eskiz: "ikatDress", "print-dizayn": "ikat", kashta: "silk", trikotaj: "knit" };
const TYPE_FILTERS: { key: "all" | JobType; label: string }[] = [
  { key: "all", label: "Hammasi" },
  ...(Object.keys(JOB_TYPE_LABEL) as JobType[]).map((k) => ({ key: k, label: JOB_TYPE_LABEL[k] })),
];

function Section({ kicker, title, aside, children, id }: { kicker: string; title: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="mt-12 scroll-mt-24">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-t border-ink/80 pt-5">
        <div>
          <p className="label">{kicker}</p>
          <h2 className="display mt-1.5 text-[28px] leading-tight sm:text-[32px]">{title}</h2>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export default async function JobsPage(props: PageProps<"/jobs">) {
  const user = await requireUser();
  const sp = await props.searchParams;
  const type = TYPE_FILTERS.find((t) => t.key === sp.type)?.key ?? "all";
  const db = readDB();
  return user.role === "designer" ? <DesignerCareer user={user} db={db} type={type} /> : <CompanyCareer user={user} db={db} />;
}

/* ================= designer ================= */

function DesignerCareer({ user, db, type }: { user: User; db: DB; type: "all" | JobType }) {
  const me = getDesigner(user.id, db);
  if (!me) return null;
  const users = new Map(db.users.map((u) => [u.id, u]));
  const level = LEVEL_ORDER.indexOf(me.profile.level);
  const next = LEVEL_ORDER[level + 1];
  const projects = projectsOf(user.id, db).length;
  const verified = new Set(me.profile.verifiedSkills);
  const unverified = me.profile.skills.filter((s) => !verified.has(s));
  const myEntries = new Set(db.challengeEntries.filter((e) => e.designerId === user.id).map((e) => e.challengeId));
  const tests = db.challenges.filter((c) => c.kind === "sinov");
  const contests = db.challenges.filter((c) => c.kind === "tanlov");
  const applied = new Set(db.applications.filter((a) => a.designerId === user.id).map((a) => a.jobId));
  const jobs = db.jobs
    .filter((j) => type === "all" || j.type === type)
    .map((j) => ({ j, fit: j.skills.filter((s) => verified.has(s)).length }))
    .sort((a, b) => b.fit / b.j.skills.length - a.fit / a.j.skills.length || b.j.createdAt.localeCompare(a.j.createdAt));

  return (
    <div className="rise">
      <header className="mb-8 max-w-2xl">
        <p className="label text-accent!">Karyera · {LEVEL_LABEL[me.profile.level]}</p>
        <h1 className="display mt-2 text-[40px] leading-[1.02] sm:text-[52px]">
          O‘sish, <em className="font-normal">isbot bilan</em>
        </h1>
        <p className="mt-3 text-[15px] text-muted">
          Sinovdan o‘ting va belgi pasportingizga tushadi. Tanlovda qatnashing, vakansiyaga profil bilan ariza yuboring.
        </p>
      </header>

      {/* career path */}
      <Card className="overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
          <div>
            <p className="label">Karyera yo‘li</p>
            <p className="display mt-2 text-[34px] leading-none">{LEVEL_LABEL[me.profile.level]}</p>
            <p className="mt-2 text-[14px] text-muted">
              {next ? (
                <>
                  Keyingi bosqich — <b className="text-ink">{LEVEL_LABEL[next]}</b>: {LEVEL_RULE[next].toLowerCase()}.
                </>
              ) : (
                "Eng yuqori bosqich. Endi jamoangizni o‘stiring."
              )}
            </p>
            <p className="mt-3 font-mono text-[12px] text-muted">
              {projects} ta jarayon kartasi · {me.reviewCount} sharh{me.rating ? ` · ★ ${me.rating.toString().replace(".", ",")}` : ""} · {me.profile.onTime}%
              muddatida
            </p>
          </div>
          <div className="rounded-2xl bg-paper p-4">
            <p className="label mb-2.5">Mahorat pasporti</p>
            <div className="flex flex-wrap gap-1.5">
              {me.profile.verifiedSkills.map((s) => (
                <Chip key={s} tone="ok">
                  ✓ {SKILL_LABEL[s]}
                </Chip>
              ))}
              {unverified.map((s) => (
                <Chip key={s} tone="outline">
                  {SKILL_LABEL[s]}
                </Chip>
              ))}
              {!me.profile.skills.length && <span className="text-[13px] text-muted">Hali belgi yo‘q</span>}
            </div>
            <p className="mt-3 text-[12px] text-muted">Belgini faqat qabul qilingan ish, sinov yoki tekshirilgan sertifikat beradi.</p>
          </div>
        </div>
        <ol className="flex overflow-x-auto border-t border-rule [scrollbar-width:thin]">
          {LEVEL_ORDER.map((l, i) => {
            const state = i < level ? "done" : i === level ? "now" : "next";
            return (
              <li
                key={l}
                aria-current={state === "now" ? "step" : undefined}
                className={cn(
                  "relative grid min-w-[168px] flex-1 content-start gap-1.5 border-r border-rule p-4 last:border-r-0 sm:p-5",
                  state === "now" && "bg-ink text-sheet",
                )}
              >
                <span className={cn("font-mono text-[11px]", state === "now" ? "opacity-70" : state === "done" ? "text-ok" : "text-muted")}>
                  {state === "done" ? "✓ " : ""}0{i + 1}
                </span>
                <span className={cn("display text-[21px] leading-tight", state === "next" && "text-muted")}>{LEVEL_LABEL[l]}</span>
                <span className={cn("text-[12.5px] leading-snug", state === "now" ? "opacity-75" : "text-muted")}>{LEVEL_RULE[l]}</span>
                {state === "now" && <span className="absolute inset-x-0 top-0 h-[3px] bg-rose" aria-hidden />}
              </li>
            );
          })}
        </ol>
      </Card>

      {/* skill tests */}
      <Section kicker="Mahorat sinovlari" title={<>Belgini <em className="font-normal">isbot bilan</em> oling</>}>
        <div className="grid gap-4 md:grid-cols-2">
          {tests.map((c) => {
            const has = verified.has(c.skill);
            const done = myEntries.has(c.id);
            return (
              <Card key={c.id} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 p-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:p-5">
                <StageThumb type={SKILL_STAGE[c.skill] ?? "sketch"} className="aspect-[3/4] w-full" />
                <div className="grid min-w-0 content-start gap-2">
                  <p className="label">
                    Sinov · {c.minutes} daqiqa · {SKILL_LABEL[c.skill]}
                  </p>
                  <h3 className="display text-[21px] leading-tight">{c.title}</h3>
                  <p className="text-[13.5px] leading-relaxed text-muted">{c.description}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {done ? (
                      <Chip tone="ok">✓ Topshirildi · belgi berildi</Chip>
                    ) : has ? (
                      <Chip tone="ok">✓ Pasportda bor</Chip>
                    ) : (
                      <ChallengeStart id={c.id} title={c.title} skill={c.skill} minutes={c.minutes} description={c.description} />
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </Section>

      {/* competitions */}
      <Section kicker="Ochiq tanlovlar" title={<>Kompaniyalar <em className="font-normal">haq to‘laydi</em></>}>
        <div className="grid gap-4 md:grid-cols-2">
          {contests.map((c) => {
            const org = c.companyId ? users.get(c.companyId) : undefined;
            const entrants = db.challengeEntries.filter((e) => e.challengeId === c.id);
            const joined = myEntries.has(c.id);
            const left = c.deadline ? daysLeft(c.deadline) : undefined;
            return (
              <article key={c.id} className="overflow-hidden rounded-2xl border border-rule bg-sheet">
                <Art variant={SKILL_ART[c.skill] ?? "trio"} label={org?.name ?? "Tanlov"} sub={`Tanlov · ${SKILL_LABEL[c.skill]}`} className="h-36 sm:h-44" />
                <div className="grid gap-3 p-5">
                  <h3 className="display text-[23px] leading-tight">{c.title}</h3>
                  <p className="text-[13.5px] leading-relaxed text-muted">{c.description}</p>
                  {c.prize && (
                    <p className="rounded-xl bg-rose-soft px-3.5 py-2.5 text-[13.5px] font-semibold text-rose">
                      <span className="label mr-2 text-rose!">Mukofot</span>
                      {c.prize}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-3">
                    <div className="flex items-center gap-2.5">
                      {entrants.length > 0 && (
                        <span className="flex -space-x-2">
                          {entrants.slice(0, 4).map((e) => {
                            const u = users.get(e.designerId);
                            return <Avatar key={e.id} name={u?.name ?? "?"} hue={u?.hue} size={26} className="ring-2 ring-sheet" />;
                          })}
                        </span>
                      )}
                      <span className="font-mono text-[11.5px] text-muted">
                        {entrants.length} ishtirokchi
                        {c.deadline && <> · {left !== undefined && left > 0 ? `${left} kun qoldi` : "yakunlandi"}</>}
                      </span>
                    </div>
                    {joined ? (
                      <Chip tone="ok">✓ Qatnashyapsiz</Chip>
                    ) : left !== undefined && left <= 0 ? (
                      <Chip tone="outline">Yopilgan</Chip>
                    ) : (
                      <JoinCompetition id={c.id} />
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Section>

      {/* vacancies */}
      <Section
        id="vakansiyalar"
        kicker="Vakansiyalar"
        title={<>Ish, <em className="font-normal">profil bilan</em></>}
        aside={<span className="font-mono text-[12px] text-muted">{jobs.length} ta</span>}
      >
        <nav aria-label="Ish turi" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0 [scrollbar-width:none]">
          {TYPE_FILTERS.map((t) => {
            const active = type === t.key;
            const n = t.key === "all" ? db.jobs.length : db.jobs.filter((j) => j.type === t.key).length;
            return (
              <Link
                key={t.key}
                href={t.key === "all" ? "/jobs#vakansiyalar" : `/jobs?type=${t.key}#vakansiyalar`}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex h-9 flex-none items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition",
                  active ? "bg-ink text-sheet" : "border border-rule bg-sheet text-ink hover:border-ink/40",
                )}
              >
                {t.label}
                <span className={cn("font-mono text-[11px]", active ? "opacity-70" : "text-muted")}>{n}</span>
              </Link>
            );
          })}
        </nav>
        {jobs.length ? (
          <div className="grid gap-3">
            {jobs.map(({ j, fit }) => (
              <JobRow key={j.id} job={j} company={users.get(j.companyId)} fit={fit} verified={verified} applied={applied.has(j.id)} />
            ))}
          </div>
        ) : (
          <Empty title="Bu turdagi vakansiya yo‘q">Boshqa turini tanlang yoki keyinroq qayting.</Empty>
        )}
      </Section>
    </div>
  );
}

function JobRow({ job, company, fit, verified, applied }: { job: Job; company?: User; fit: number; verified: Set<Skill>; applied: boolean }) {
  return (
    <article className="grid gap-4 rounded-2xl border border-rule bg-sheet p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5">
      <div className="flex min-w-0 gap-3.5">
        <Avatar name={company?.name ?? "?"} hue={company?.hue} size={44} />
        <div className="grid min-w-0 gap-1.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="display text-[21px] leading-tight">{job.title}</h3>
            <Chip tone="outline" className="h-6! text-[11.5px]!">
              {JOB_TYPE_LABEL[job.type]}
            </Chip>
          </div>
          <p className="truncate text-[13px] text-muted">
            {company?.name ?? "Kompaniya"} · {job.city} · {timeAgo(job.createdAt)}
          </p>
          <p className="text-[13.5px]">{job.description}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            {job.skills.map((s) => (
              <Chip key={s} tone={verified.has(s) ? "ok" : "outline"} className="h-6! text-[11.5px]!">
                {verified.has(s) ? "✓ " : ""}
                {SKILL_LABEL[s]}
              </Chip>
            ))}
            <span className={cn("ml-1 font-mono text-[11px]", fit === job.skills.length ? "text-ok" : "text-muted")}>
              {fit}/{job.skills.length} pasportda
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-rule pt-3 sm:grid sm:justify-items-end sm:border-0 sm:pt-0">
        <p className="font-mono text-[13px] font-semibold">{job.salary}</p>
        {applied ? <Chip tone="ok">✓ Ariza yuborilgan</Chip> : <ApplyJob jobId={job.id} title={job.title} company={company?.name ?? "Kompaniya"} salary={job.salary} />}
      </div>
    </article>
  );
}

/* ================= company ================= */

function CompanyCareer({ user, db }: { user: User; db: DB }) {
  const users = new Map(db.users.map((u) => [u.id, u]));
  const jobs = db.jobs.filter((j) => j.companyId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const apps = db.applications.filter((a) => jobs.some((j) => j.id === a.jobId));
  const contests = db.challenges.filter((c) => c.kind === "tanlov" && c.companyId === user.id);
  const entrants = db.challengeEntries.filter((e) => contests.some((c) => c.id === e.challengeId));

  return (
    <div className="rise">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="label text-accent!">Iste’dodlar</p>
          <h1 className="display mt-2 text-[40px] leading-[1.02] sm:text-[52px]">
            Vakansiya va <em className="font-normal">tanlovlar</em>
          </h1>
          <p className="mt-3 text-[15px] text-muted">Arizalar profil, jarayon kartalari va tekshirilgan mahorat belgilari bilan keladi.</p>
        </div>
        <CreateJob city={user.city} />
      </header>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Vakansiya" value={jobs.length} hint="faol" />
        <Stat label="Arizalar" value={apps.length} hint={apps.length ? "ko‘rib chiqing" : "hali yo‘q"} tone={apps.length ? "rose" : undefined} />
        <Stat label="Tanlovda" value={entrants.length} hint="ishtirokchi" />
      </div>

      <section className="mt-10">
        <div className="mb-5 flex items-end justify-between gap-3 border-t border-ink/80 pt-5">
          <h2 className="display text-[28px] leading-tight sm:text-[32px]">Vakansiyalaringiz</h2>
        </div>
        {jobs.length ? (
          <div className="grid gap-4">
            {jobs.map((j) => {
              const list = apps.filter((a) => a.jobId === j.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
              const suggested = db.designers
                .filter((d) => d.available && d.verifiedSkills.some((s) => j.skills.includes(s)) && !list.some((a) => a.designerId === d.userId))
                .sort((a, b) => b.verifiedSkills.filter((s) => j.skills.includes(s)).length - a.verifiedSkills.filter((s) => j.skills.includes(s)).length)
                .slice(0, 3);
              return (
                <Card key={j.id} className="overflow-hidden">
                  <div className="grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="display text-[23px] leading-tight">{j.title}</h3>
                        <Chip tone="outline" className="h-6! text-[11.5px]!">
                          {JOB_TYPE_LABEL[j.type]}
                        </Chip>
                      </div>
                      <p className="mt-1 text-[13px] text-muted">
                        {j.city} · <span className="font-mono">{j.salary}</span> · {dateUz(j.createdAt)}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {j.skills.map((s) => (
                          <Chip key={s} tone="outline" className="h-6! text-[11.5px]!">
                            {SKILL_LABEL[s]}
                          </Chip>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:grid sm:justify-items-end">
                      <p className="display text-[40px] leading-none [font-variant-numeric:lining-nums]">{list.length}</p>
                      <div className="grid gap-1.5 sm:justify-items-end">
                        <span className="label">ariza</span>
                        {list.length > 0 && (
                          <span className="flex -space-x-2">
                            {list.slice(0, 5).map((a) => {
                              const u = users.get(a.designerId);
                              return u ? (
                                <Link key={a.id} href={`/designers/${u.slug}`} aria-label={u.name} title={u.name} className="rounded-full transition hover:-translate-y-0.5">
                                  <Avatar name={u.name} hue={u.hue} size={28} className="ring-2 ring-sheet" />
                                </Link>
                              ) : null;
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {list.length > 0 ? (
                    <ul className="divide-y divide-rule border-t border-rule">
                      {list.map((a) => {
                        const d = db.designers.find((x) => x.userId === a.designerId);
                        const u = users.get(a.designerId);
                        if (!u) return null;
                        return (
                          <li key={a.id} className="flex flex-wrap items-start gap-3 px-5 py-4">
                            <Avatar name={u.name} hue={u.hue} size={38} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-2">
                                <Link href={`/designers/${u.slug}`} className="font-semibold hover:text-accent">
                                  {u.name}
                                </Link>
                                <span className="text-[12.5px] text-muted">
                                  {d ? `${d.title} · ${LEVEL_LABEL[d.level]}` : u.city} · {timeAgo(a.createdAt)}
                                </span>
                              </div>
                              {a.note && <p className="mt-1 text-[13.5px] text-muted">«{a.note}»</p>}
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {j.skills.map((s) =>
                                  d?.verifiedSkills.includes(s) ? (
                                    <Chip key={s} tone="ok" className="h-6! text-[11.5px]!">
                                      ✓ {SKILL_LABEL[s]}
                                    </Chip>
                                  ) : null,
                                )}
                              </div>
                            </div>
                            <Link
                              href={`/designers/${u.slug}`}
                              className="inline-flex h-8 items-center rounded-full border border-rule px-3 text-[12.5px] font-semibold hover:border-ink/40"
                            >
                              Profil →
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="border-t border-rule bg-paper/60 px-5 py-4">
                      <p className="text-[13px] text-muted">Hali ariza yo‘q. Pasportida shu belgilar bor dizaynerlar:</p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {suggested.map((d) => {
                          const u = users.get(d.userId);
                          if (!u) return null;
                          return (
                            <Link
                              key={d.userId}
                              href={`/designers/${u.slug}`}
                              className="inline-flex h-9 items-center gap-2 rounded-full border border-rule bg-sheet pl-1 pr-3 text-[13px] font-medium hover:border-ink/40"
                            >
                              <Avatar name={u.name} hue={u.hue} size={28} />
                              {u.name}
                            </Link>
                          );
                        })}
                        {!suggested.length && <span className="text-[13px] text-muted">Hozircha mos bo‘sh dizayner yo‘q.</span>}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        ) : (
          <Empty title="Hali vakansiya yo‘q" action={<CreateJob city={user.city} />}>
            Birinchi vakansiyani e’lon qiling, mos dizaynerlarga xabar boradi.
          </Empty>
        )}
      </section>

      {contests.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 border-t border-ink/80 pt-5">
            <h2 className="display text-[28px] leading-tight sm:text-[32px]">Tanlovlaringiz</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {contests.map((c) => {
              const list = entrants.filter((e) => e.challengeId === c.id);
              return (
                <article key={c.id} className="overflow-hidden rounded-2xl border border-rule bg-sheet">
                  <Art variant={SKILL_ART[c.skill] ?? "trio"} label={c.title} sub={c.deadline ? `${dateUz(c.deadline)} gacha` : "Tanlov"} className="h-32" />
                  <div className="grid gap-3 p-5">
                    <p className="text-[13.5px] text-muted">{c.prize}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      {list.length ? (
                        list.map((e) => {
                          const u = users.get(e.designerId);
                          return u ? (
                            <Link
                              key={e.id}
                              href={`/designers/${u.slug}`}
                              className="inline-flex h-9 items-center gap-2 rounded-full border border-rule pl-1 pr-3 text-[13px] font-medium hover:border-ink/40"
                            >
                              <Avatar name={u.name} hue={u.hue} size={28} />
                              {u.name}
                            </Link>
                          ) : null;
                        })
                      ) : (
                        <span className="text-[13px] text-muted">Hali ishtirokchi yo‘q</span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
