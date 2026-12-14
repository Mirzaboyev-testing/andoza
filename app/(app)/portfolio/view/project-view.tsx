"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { companyByName, getDesigner, stagesOf } from "@/lib/queries";
import { sha256Sync } from "@/lib/sha256";
import { LEVEL_LABEL, STAGE_FORMATS, STAGE_LABEL, STAGE_ORDER } from "@/lib/labels";
import { cn, dateUz, dayMonth, isImage, shortHash, stamp } from "@/lib/format";
import type { DB, MentorReview, Stage, StageType } from "@/lib/types";
import { Art, StageThumb } from "@/components/art/art";
import { Avatar, ButtonLink, Card, Chip } from "@/components/ui/primitives";
import { SealStamp } from "@/components/portfolio/seal";
import { StageUploadButton } from "@/components/portfolio/stage-upload";
import { MentorRequestButton } from "@/components/portfolio/mentor-request";
import { CopyHash, SealVerifier, type SealEntry, type SealSample } from "@/components/portfolio/seal-verifier";
import { STAGE_HINT } from "@/components/portfolio/options";
import { pageTitle } from "@/lib/env";

const num = (t: StageType) => String(STAGE_ORDER.indexOf(t) + 1).padStart(2, "0");
const seedText = (s: Stage) => `andoza:${s.id}`;
const isSeedSeal = (s: Stage) => !s.fileUrl && sha256Sync(new TextEncoder().encode(seedText(s))) === s.sha256;
/** Uploaded images are kept as a downscaled JPEG preview; other files as the original bytes. */
const isPreview = (s: Stage) => isImage(s.fileType, s.fileName) && !/svg/i.test(s.fileType ?? "") && !/\.svg$/i.test(s.fileName ?? "");
const hasOriginal = (s: Stage) => Boolean(s.fileUrl) && !isPreview(s);
function downloadName(s: Stage): string {
  const name = s.fileName ?? `${s.type}`;
  return isPreview(s) && !/\.jpe?g$/i.test(name) ? `${name.replace(/\.[^.]+$/, "")}-nusxa.jpg` : name;
}

export function ProcessCardView() {
  const sp = useSearchParams();
  const viewer = useUser();
  const db = useDB();
  const project = db.projects.find((p) => p.id === (sp.get("id") ?? ""));
  const d = project ? getDesigner(project.designerId, db) : undefined;
  if (!project || !d) return <ProjectMissing />;

  const isOwner = viewer.id === project.designerId;
  const isCompany = viewer.role === "company";
  const clientUser = companyByName(project.client, db);
  const stages = stagesOf(project.id, db);
  const byType = new Map(stages.map((s) => [s.type, s]));
  const done = stages.length;
  const total = STAGE_ORDER.length;
  const latest = [...stages].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const approved = stages.find((s) => s.approvedBy);
  const heroImage = [...stages].reverse().find((s) => s.fileUrl && isImage(s.fileType, s.fileName));
  const missing = STAGE_ORDER.filter((t) => !byType.has(t));
  const mentorNotes = (db.mentorReviews ?? []).filter((m) => m.projectId === project.id);
  const doneNotes = mentorNotes
    .filter((m) => m.status === "done" && m.text)
    .sort((a, b) => (b.doneAt ?? b.createdAt).localeCompare(a.doneAt ?? a.createdAt));
  const pendingNote = mentorNotes.find((m) => m.status === "requested");

  const seals: SealEntry[] = stages.map((s) => ({ label: STAGE_LABEL[s.type], num: num(s.type), sha256: s.sha256, when: stamp(s.createdAt) }));
  // A known original for the "try it" buttons: the newest file kept byte-for-byte, else a seeded seal.
  const sampleStage = [...stages].reverse().find(hasOriginal) ?? [...stages].reverse().find(isSeedSeal);
  const sample: SealSample | undefined = sampleStage
    ? {
        label: STAGE_LABEL[sampleStage.type],
        source: sampleStage.fileUrl ? { kind: "url", url: sampleStage.fileUrl } : { kind: "text", text: seedText(sampleStage) },
      }
    : undefined;

  return (
    <div className="rise">
      <title>{pageTitle(`${project.title} · Jarayon kartasi`)}</title>
      <nav aria-label="Yo‘l" className="mb-5 flex min-w-0 items-center gap-2 text-[13px] text-muted">
        <Link href="/designers" className="hover:text-ink">
          Dizaynerlar
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/designers/view?slug=${d.user.slug}`} className="min-w-0 truncate hover:text-ink">
          {d.user.name}
        </Link>
        <span aria-hidden>/</span>
        <span className="min-w-0 truncate text-ink">{project.title}</span>
      </nav>

      {/* ---------- hero ---------- */}
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-rule lg:aspect-auto lg:min-h-[460px]">
          {heroImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={heroImage.fileUrl} alt={`${project.title} — ${STAGE_LABEL[heroImage.type]}`} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <Art variant={project.cover} seed={project.id} src={project.photo} className="absolute inset-0 h-full w-full" />
          )}
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-sheet/90 px-3 py-1.5 text-[12.5px] font-semibold text-ink shadow-soft backdrop-blur">
              <span className={cn("h-2 w-2 rounded-full", done === total ? "bg-ok" : "bg-accent")} />
              {done} / {total} muhrlangan
            </span>
            <span className="rounded-full bg-sheet/90 px-3 py-1.5 font-mono text-[11.5px] font-semibold text-ink backdrop-blur">{project.season}</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-col">
          <p className="label text-accent!">Jarayon kartasi · {project.season}</p>
          <h1 className="display mt-3 text-[40px] leading-[1.02] sm:text-[54px]">{project.title}</h1>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <Chip tone="outline">{project.category}</Chip>
            {project.fabric && <Chip tone="outline">{project.fabric}</Chip>}
            {project.client ? (
              clientUser ? (
                <Link href={`/companies/view?slug=${clientUser.slug}`} className="rounded-full transition hover:opacity-80" title="Buyurtmachi profili">
                  <Chip tone="accent">Buyurtmachi: {project.client} →</Chip>
                </Link>
              ) : (
                <Chip tone="accent">Buyurtmachi: {project.client}</Chip>
              )
            ) : (
              <Chip tone="outline">Shaxsiy loyiha</Chip>
            )}
          </div>
          {project.summary && <p className="mt-5 max-w-xl text-[16px] leading-relaxed">{project.summary}</p>}

          <div className="mt-6 flex items-end gap-4">
            <p className="display text-[76px] leading-[0.82] [font-variant-numeric:lining-nums_tabular-nums]">
              {done}
              <span className="text-[34px] text-muted"> / {total}</span>
            </p>
            <p className="label pb-1.5 leading-relaxed">
              bosqich
              <br />
              muhrlangan
            </p>
          </div>
          <div className="mt-4 grid max-w-md grid-cols-7 gap-1" aria-hidden>
            {STAGE_ORDER.map((t) => (
              <span key={t} className={cn("h-1.5 rounded-full", byType.has(t) ? "bg-accent" : "bg-rule")} />
            ))}
          </div>

          <div className="mt-auto pt-7">
            <Link
              href={`/designers/view?slug=${d.user.slug}`}
              className="flex items-center gap-3 rounded-2xl border border-rule bg-sheet p-3 pr-4 transition hover:border-ink/30"
            >
              <Avatar name={d.user.name} id={d.user.id} hue={d.user.hue} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{d.user.name}</span>
                <span className="block truncate text-[12.5px] text-muted">
                  {d.profile.title} · {LEVEL_LABEL[d.profile.level]}
                </span>
              </span>
              <span aria-hidden className="text-muted">
                →
              </span>
            </Link>
            {isCompany && (
              <ButtonLink href={`/designers/view?slug=${d.user.slug}`} className="mt-3 w-full sm:w-auto">
                Dizayner profili va paketlari
              </ButtonLink>
            )}
          </div>
        </div>
      </section>

      {/* ---------- pipeline ---------- */}
      <Card className="mt-10 p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="display text-[26px] leading-tight">Moodboard’dan lookbook’gacha</h2>
          <p className="text-[13px] text-muted">
            {isOwner && missing.length
              ? `Yana ${missing.length} bosqich — to‘liq karta moslik foizini oshiradi`
              : done === total
                ? "Barcha bosqichlar fayl bilan isbotlangan"
                : `${missing.length} bosqich hali yuklanmagan`}
          </p>
        </div>

        <div className="-mx-5 snap-x overflow-x-auto px-5 pb-2 sm:-mx-6 sm:px-6 [scrollbar-width:thin]">
          <ol className="grid min-w-[860px] grid-cols-7 gap-3 xl:min-w-0">
            {STAGE_ORDER.map((t, i) => {
              const s = byType.get(t);
              const next = STAGE_ORDER[i + 1];
              const nextDone = next ? byType.has(next) : false;
              return (
                <li key={t} className="grid min-w-0 snap-start content-start gap-3">
                  {s ? (
                    <a href={`#st-${t}`} className="group block rounded-xl" aria-label={`${STAGE_LABEL[t]}: muhrni ko‘rish`}>
                      <StageThumb
                        type={t}
                        fileUrl={s.fileUrl}
                        isImage={isImage(s.fileType, s.fileName)}
                        fileName={s.fileName}
                        seed={project.id}
                        photos={s.photos}
                        className="aspect-[3/4] w-full transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-soft"
                      />
                    </a>
                  ) : (
                    <div className="pattern-paper grid aspect-[3/4] place-items-center rounded-xl border-[1.5px] border-dashed border-rule p-2 text-center">
                      {isOwner ? (
                        <div className="grid justify-items-center gap-2.5">
                          <span className="font-mono text-[10.5px] text-muted">{STAGE_FORMATS[t]}</span>
                          <StageUploadButton projectId={project.id} type={t} index={i} />
                        </div>
                      ) : (
                        <span className="label">Kutilmoqda</span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center" aria-hidden>
                    <span
                      className={cn(
                        "grid h-6 w-6 flex-none place-items-center rounded-full font-mono text-[10.5px] font-semibold",
                        s ? "bg-ok text-sheet" : "border border-dashed border-ink/30 bg-sheet text-muted",
                      )}
                    >
                      {s ? "✓" : i + 1}
                    </span>
                    {next && (
                      <span className={cn("-mr-3 ml-1.5 h-0 flex-1 border-t-[1.5px]", s && nextDone ? "border-accent" : "border-dashed border-rule")} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-muted">{num(t)}</p>
                    <p className="truncate text-[14px] font-semibold leading-tight">{STAGE_LABEL[t]}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">{STAGE_FORMATS[t]}</p>
                    {s ? (
                      <p className="mt-1.5 text-[12px] font-semibold text-ok">✓ {dayMonth(s.createdAt)}</p>
                    ) : (
                      <p className="mt-1.5 text-[12px] text-muted">—</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Mualliflik muhri strip */}
        {latest ? (
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-rule bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <SealStamp id="seal-strip" size={62} className="text-accent" />
              <div className="min-w-0">
                <span className="inline-flex h-7 items-center rounded-full bg-ink px-3 text-[12px] font-semibold text-sheet">Mualliflik muhri</span>
                <p className="mt-1.5 truncate text-[13.5px]">
                  <b>{d.user.name}</b> <span className="text-muted">· {done} ta fayl muhrlangan</span>
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
              <div>
                <dt className="label">Oxirgi muhr</dt>
                <dd className="mt-0.5 font-mono text-[13px]">{stamp(latest.createdAt)}</dd>
              </div>
              <div>
                <dt className="label">SHA-256</dt>
                <dd className="mt-0.5 font-mono text-[13px]">{shortHash(latest.sha256)}</dd>
              </div>
              {approved && (
                <div className="col-span-2">
                  <dt className="sr-only">Qabul</dt>
                  <dd>
                    <Chip tone="ok">✓ Buyurtmachi qabul qildi</Chip>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-3.5 rounded-2xl border border-dashed border-rule p-4">
            <SealStamp id="seal-empty" size={52} mark="·" className="text-rule" />
            <p className="text-[13.5px] text-muted">
              {isOwner
                ? "Muhr hali yo‘q. Birinchi bosqich faylini yuklang — vaqt va SHA-256 izi darhol yoziladi."
                : "Dizayner hali birorta bosqichni muhrlamagan."}
            </p>
          </div>
        )}
      </Card>

      {/* ---------- mentor review ---------- */}
      {(doneNotes.length > 0 || isOwner) && (
        <section aria-labelledby="mentor-title" className="mt-10">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <h2 id="mentor-title" className="display text-[24px] leading-tight">
              Mentor izohi
            </h2>
            {isOwner && !pendingNote && doneNotes.length > 0 && <MentorRequestButton projectId={project.id} projectTitle={project.title} />}
          </div>
          <div className="grid gap-3">
            {doneNotes.map((m) => (
              <MentorNote key={m.id} note={m} db={db} />
            ))}
            {isOwner && pendingNote && (
              <div className="pattern-paper flex items-start gap-4 rounded-2xl border border-dashed border-rule p-5">
                <span aria-hidden className="grid h-11 w-11 flex-none place-items-center rounded-full border border-dashed border-accent/50 bg-sheet">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold">Mentor ko‘rigi kutilmoqda</p>
                  <p className="mt-1 text-[13.5px] leading-snug text-muted">
                    Savolingiz: «{pendingNote.request}» · yuborildi {dayMonth(pendingNote.createdAt)}. Odatda 2–3 kun ichida javob keladi.
                  </p>
                </div>
              </div>
            )}
            {isOwner && !pendingNote && doneNotes.length === 0 && (
              <div className="flex flex-col gap-4 rounded-2xl border border-rule bg-sheet p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold">Senior dizayner ko‘zi bilan tekshiring</p>
                  <p className="mt-1 max-w-xl text-[13.5px] leading-snug text-muted">
                    Mentor kartangizni ko‘rib, fabrikaga tayyorligini baholaydi. Izoh shu yerda chiqadi va kompaniyalarga ishonch beradi.
                    {d.profile.level === "talaba" ? " Talabalarga oyiga 1 ta ko‘rik bepul." : ""}
                  </p>
                </div>
                <MentorRequestButton projectId={project.id} projectTitle={project.title} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ---------- ledger + verifier ---------- */}
      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="ledger-title" className="min-w-0">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 id="ledger-title" className="display text-[24px] leading-tight">
              Muhrlar daftari
            </h2>
            <span className="label">{done} ta muhr</span>
          </div>
          {stages.length ? (
            // @container: the full hash wraps only when the card is wide (not in the narrow 1024–1279 px column)
            <Card className="@container overflow-hidden">
              <ol>
                {stages.map((s) => (
                  <li
                    key={s.id}
                    id={`st-${s.type}`}
                    className="grid scroll-mt-24 grid-cols-[56px_minmax(0,1fr)] gap-4 border-b border-rule p-4 last:border-0 target:bg-accent-soft/50 sm:grid-cols-[72px_minmax(0,1fr)] sm:p-5"
                  >
                    <StageThumb
                      type={s.type}
                      fileUrl={s.fileUrl}
                      isImage={isImage(s.fileType, s.fileName)}
                      fileName={s.fileName}
                      seed={project.id}
                      photos={s.photos}
                      className="aspect-[3/4] w-full"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <p className="text-[15px] font-semibold">
                          <span className="mr-1.5 font-mono text-[11.5px] font-normal text-muted">{num(s.type)}</span>
                          {STAGE_LABEL[s.type]}
                        </p>
                        <span className="font-mono text-[11.5px] text-muted">{stamp(s.createdAt)}</span>
                      </div>
                      <p className={cn("mt-1 text-[13.5px] leading-snug", s.note ? "text-ink" : "text-muted")}>{s.note ?? STAGE_HINT[s.type]}</p>
                      <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-rule bg-paper py-1.5 pl-3 pr-1.5">
                        <span className="label flex-none">SHA-256</span>
                        <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] @md:whitespace-normal @md:break-all">{s.sha256}</code>
                        <CopyHash value={s.sha256} />
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
                        {s.fileUrl ? (
                          <a
                            href={s.fileUrl}
                            download={downloadName(s)}
                            title={isPreview(s) ? "Brauzerda kichraytirilgan nusxa. Muhr asl fayldan olingan." : undefined}
                            className="font-semibold text-accent hover:underline"
                          >
                            {isPreview(s) ? "Ko‘rish nusxasi ↓" : "Faylni yuklab olish ↓"}
                          </a>
                        ) : s.fileName ? (
                          <span className="text-muted">Fayl katta — brauzerda faqat muhri saqlangan</span>
                        ) : (
                          <span className="text-muted">Demo bosqich · fayl namunasi</span>
                        )}
                        {s.fileName && <span className="truncate font-mono text-[11.5px] text-muted">{s.fileName}</span>}
                        {s.approvedBy && (
                          // long company names wrap instead of being cut off in the narrow column
                          <Chip tone="ok" className="h-auto! min-h-7 whitespace-normal! py-1 leading-snug!">
                            ✓ {s.approvedBy} qabul qildi
                          </Chip>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
              {missing.length > 0 && (
                <p className="border-t border-dashed border-rule bg-paper px-5 py-3 text-[12.5px] text-muted">
                  Yetishmayapti: {missing.map((t) => STAGE_LABEL[t]).join(", ")}
                </p>
              )}
            </Card>
          ) : (
            <div className="pattern-paper rounded-2xl border border-dashed border-rule px-6 py-10 text-center">
              <p className="display text-xl">Daftar bo‘sh</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                {isOwner ? "Yuqoridagi bosqichlardan birida «+ Yuklash» ni bosing." : "Muhrlangan bosqichlar shu yerda to‘liq hash bilan chiqadi."}
              </p>
            </div>
          )}
        </section>

        <aside className="order-first min-w-0 lg:order-none">
          <Card className="p-5 lg:sticky lg:top-24">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label text-accent!">Brauzerda tekshiruv</p>
                <h2 className="display mt-1.5 text-[24px] leading-tight">Muhrni tekshirish</h2>
              </div>
              <SealStamp id="seal-verify" size={46} className="text-accent" />
            </div>
            <p className="mb-4 mt-2 text-[13.5px] leading-snug text-muted">
              Sizga yuborilgan andoza yoki tech pack haqiqatan shu dizaynerniki-mi? Faylni tashlang — iz shu kartadagi muhrlar bilan solishtiriladi.
            </p>
            <SealVerifier seals={seals} designer={d.user.name} sample={sample} />
          </Card>
        </aside>
      </div>

      {/* ---------- side notes ---------- */}
      <section aria-label="Qanday ishlaydi" className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-3">
        {[
          { n: "01", t: "Fayl o‘zi isbot", d: "Har bosqichda haqiqiy ish fayli: DXF, PDF, ZPRJ. Chiroyli surat emas — fabrikada ishlaydigan hujjat." },
          { n: "02", t: "Mualliflik muhri", d: "Yuklangan zahoti fayl SHA-256 izi va vaqt bilan muhrlanadi. Nusxa olgan odam uni o‘z nomiga muhrlay olmaydi." },
          { n: "03", t: "To‘lov bilan bog‘liq", d: "Shartnomada bosqich xuddi shu muhr bilan topshiriladi. Buyurtmachi qabul qilsa, escrow’dagi ulush o‘tkaziladi." },
        ].map((x) => (
          <div key={x.n} className="bg-sheet p-5 sm:p-6">
            <p className="font-mono text-[11px] text-accent">{x.n}</p>
            <h3 className="display mt-2 text-[21px] leading-tight">{x.t}</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{x.d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

/** Unknown id (was not-found.tsx in the server build). */
function ProjectMissing() {
  return (
    <div className="rise mx-auto grid max-w-xl justify-items-center gap-5 py-10 text-center">
      <title>{pageTitle("Karta topilmadi")}</title>
      <div className="grid w-full max-w-sm grid-cols-3 gap-2">
        <StageThumb type="sketch" className="aspect-[3/4]" />
        <div className="pattern-paper aspect-[3/4] rounded-xl border-[1.5px] border-dashed border-rule" />
        <div className="pattern-paper aspect-[3/4] rounded-xl border-[1.5px] border-dashed border-rule" />
      </div>
      <p className="label text-accent!">404 · Jarayon kartasi</p>
      <h1 className="display text-[38px] leading-tight">Bu karta topilmadi</h1>
      <p className="max-w-sm text-[15px] text-muted">Loyiha o‘chirilgan yoki havola noto‘g‘ri. Dizaynerlar profilidan boshqa kartalarni ko‘ring.</p>
      <ButtonLink href="/designers">Dizaynerlar katalogi</ButtonLink>
    </div>
  );
}

/** A senior's written review of this card. */
function MentorNote({ note, db }: { note: MentorReview; db: DB }) {
  const mentor = note.mentorId ? getDesigner(note.mentorId, db) : undefined;
  const name = mentor?.user.name ?? "ANDOZA mentori";
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
        <div className="flex items-center gap-3 sm:w-[210px] sm:flex-none sm:flex-col sm:items-start">
          <Avatar name={name} id={mentor?.user.id} hue={mentor?.user.hue ?? 230} size={52} />
          <div className="min-w-0">
            {mentor ? (
              <Link href={`/designers/view?slug=${mentor.user.slug}`} className="block truncate font-semibold hover:underline">
                {name}
              </Link>
            ) : (
              <p className="truncate font-semibold">{name}</p>
            )}
            {mentor && <p className="truncate text-[12.5px] text-muted">{mentor.profile.title}</p>}
            {mentor && (
              <Chip tone="accent" className="mt-2">
                {LEVEL_LABEL[mentor.profile.level]} · mentor
              </Chip>
            )}
          </div>
        </div>
        <div className="min-w-0 flex-1 sm:border-l sm:border-rule sm:pl-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="label text-accent!">✓ Mentor ko‘rigi</p>
            <span className="font-mono text-[11.5px] text-muted">{dateUz(note.doneAt ?? note.createdAt)}</span>
          </div>
          <p className="mt-2 text-[13px] leading-snug text-muted">Savol: «{note.request}»</p>
          <blockquote className="display mt-3 text-[20px] italic leading-snug sm:text-[22px]">«{note.text}»</blockquote>
        </div>
      </div>
    </Card>
  );
}
