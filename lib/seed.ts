import { sha256Sync } from "./sha256";
import { DEMO_EMAIL_DOMAIN, DEMO_PASSWORD, hashPassword } from "./auth";
import type { ArtVariant, Brief, Challenge, CompanyProfile, Contract, Credential, DB, DesignerProfile, ExperienceItem, Job, Lesson, MentorReview, Milestone, Notification, Product, Project, Proposal, Review, Stage, StageType, User } from "./types";
import { defaultPackages } from "@/components/portfolio/options";
import { planForBrief } from "@/components/deal/plan";

// Demo data. All people and companies are fictional and marked "(demo)" where shown.

const sha = (s: string) => sha256Sync(new TextEncoder().encode(`andoza:${s}`));

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** 26 weeks × 7 days, with two seasonal peaks. */
function activity(seed: number, intensity: number): number[] {
  const r = rng(seed);
  const out: number[] = [];
  for (let w = 0; w < 26; w++) {
    const peak = (w >= 6 && w <= 11) || (w >= 18 && w <= 23) ? 0.3 : 0;
    for (let d = 0; d < 7; d++) {
      const v = r() * intensity + peak - (d === 6 ? 0.25 : 0);
      out.push(v < 0.28 ? 0 : v < 0.45 ? 1 : v < 0.62 ? 2 : v < 0.8 ? 3 : 4);
    }
  }
  return out;
}

const d = (s: string) => new Date(s).toISOString();

export function buildSeed(): DB {
  // ---------- users ----------
  const users: User[] = [
    { id: "u_dilnoza", role: "designer", name: "Dilnoza Karimova", slug: "dilnoza-karimova", city: "Toshkent", hue: 230, bio: "Texnik dizayn va konstruktorlik. Fabrikada to‘g‘ri chiqadigan kiyim yarataman: eskizdan grading’gacha.", createdAt: d("2025-09-01") },
    { id: "u_jasur", role: "designer", name: "Jasur Toshmatov", slug: "jasur-toshmatov", city: "Samarqand", hue: 150, bio: "15 yillik konstruktor. Erkaklar va ayollar kiyimi andozasi, Gerber va grading.", createdAt: d("2025-10-11") },
    { id: "u_madina", role: "designer", name: "Madina Rahimova", slug: "madina-rahimova", city: "Toshkent", hue: 330, bio: "Romantik va minimal kolleksiyalar. Eskiz, CLO 3D va tech pack.", createdAt: d("2026-01-20") },
    { id: "u_malika", role: "designer", name: "Malika Yusupova", slug: "malika-yusupova", city: "Buxoro", hue: 20, bio: "Atlas va adras naqshlarini zamonaviy printga aylantiraman.", createdAt: d("2025-11-02") },
    { id: "u_sardor", role: "designer", name: "Sardor Aliyev", slug: "sardor-aliyev", city: "Toshkent", hue: 200, bio: "CLO 3D’da kiyim modellashtiraman: fizik namunasiz tez tasdiqlash.", createdAt: d("2026-02-14") },
    { id: "u_nigora", role: "designer", name: "Nigora Saidova", slug: "nigora-saidova", city: "Buxoro", hue: 45, bio: "Zardo‘zlik va kashta ustasi. To‘y va milliy liboslar uchun elementlar.", createdAt: d("2025-08-15") },
    { id: "u_bekzod", role: "designer", name: "Bekzod Ergashev", slug: "bekzod-ergashev", city: "Toshkent", hue: 280, bio: "Streetwear, oversize siluetlar va grafik printlar.", createdAt: d("2026-04-03") },
    { id: "u_kamola", role: "designer", name: "Kamola Nazarova", slug: "kamola-nazarova", city: "Toshkent", hue: 350, bio: "Stilist: lookbook, kampaniya va shaxsiy garderob.", createdAt: d("2026-03-09") },
    { id: "u_otabek", role: "designer", name: "Otabek Qodirov", slug: "otabek-qodirov", city: "Namangan", hue: 110, bio: "Trikotaj: sviter, kardigan, bolalar to‘plamlari. Mashina to‘quvi uchun tech pack.", createdAt: d("2025-12-01") },
    { id: "u_zarina", role: "designer", name: "Zarina Hamidova", slug: "zarina-hamidova", city: "Toshkent", hue: 300, bio: "To‘qimachilik institutining 3-kurs talabasi. Milliy motivlar va avangard.", createdAt: d("2026-09-01") },

    { id: "c_bahor", role: "company", name: "Bahor Tekstil (demo)", slug: "bahor-tekstil", city: "Toshkent", hue: 140, bio: "Aniq tech pack — fabrikaning yarim ishi.", createdAt: d("2025-09-10") },
    { id: "c_oydin", role: "company", name: "Oydin Atelier (demo)", slug: "oydin-atelier", city: "Toshkent", hue: 320, bio: "Atlasni har kuni kiyiladigan kiyimga aylantiramiz.", createdAt: d("2025-10-01") },
    { id: "c_qoqon", role: "company", name: "Qo‘qon Trikotaj (demo)", slug: "qoqon-trikotaj", city: "Qo‘qon", hue: 30, bio: "Trikotaj va bolalar kiyimi fabrikasi.", createdAt: d("2025-11-21") },
    { id: "c_shahlo", role: "company", name: "Shahlo Olimova", slug: "shahlo-olimova", city: "Toshkent", hue: 15, bio: "Aprel oyidagi to‘yim uchun milliy uslubdagi libos tikdirmoqchiman.", createdAt: d("2026-12-01") },
    { id: "c_lola", role: "company", name: "Lola Boutique (demo)", slug: "lola-boutique", city: "Toshkent", hue: 0, bio: "Instagram va onlayn do‘kon orqali sotadigan butik.", createdAt: d("2026-01-05") },
  ];

  // ---------- designer profiles ----------
  // pastOrders: accepted orders before joining ANDOZA (off-platform history). Together with the
  // reviewed platform jobs they put every designer at or above their level's LEVEL_RULE threshold.
  const designers: DesignerProfile[] = [
    { userId: "u_dilnoza", title: "Texnik dizayner · Konstruktor-modelyer", specialties: ["texnik", "konstruktor"], skills: ["tech-pack", "andoza-dxf", "clo-3d", "grading", "illustrator", "grafis", "gemini-cad"], verifiedSkills: ["tech-pack", "andoza-dxf", "clo-3d", "grading", "grafis"], styleDna: [{ style: "minimalizm", pct: 45 }, { style: "milliy", pct: 35 }, { style: "streetwear", pct: 20 }], level: "middle", rateFrom: 6_000_000, rateTo: 10_000_000, available: true, views: 1284, onTime: 96, activity: activity(11, 0.8), covers: ["studio", "ikatDress", "pleat", "paper", "weave"], pastOrders: 12 },
    { userId: "u_jasur", title: "Konstruktor-modelyer", specialties: ["konstruktor"], skills: ["andoza-dxf", "grading", "gerber", "tech-pack", "grafis", "lectra"], verifiedSkills: ["andoza-dxf", "grading", "gerber", "grafis"], styleDna: [{ style: "klassika", pct: 50 }, { style: "minimalizm", pct: 30 }, { style: "sport", pct: 20 }], level: "senior", rateFrom: 8_000_000, rateTo: 14_000_000, available: true, views: 932, onTime: 91, activity: activity(23, 0.7), covers: ["weave", "paper", "denim", "linen", "studio"], pastOrders: 27 },
    { userId: "u_madina", title: "Fashion dizayner", specialties: ["fashion"], skills: ["eskiz", "illustrator", "tech-pack", "clo-3d"], verifiedSkills: ["tech-pack"], styleDna: [{ style: "romantik", pct: 40 }, { style: "minimalizm", pct: 35 }, { style: "milliy", pct: 25 }], level: "junior", rateFrom: 4_000_000, rateTo: 7_000_000, available: true, views: 611, onTime: 94, activity: activity(37, 0.65), covers: ["pleat", "silk", "studio", "trio", "linen"], pastOrders: 3 },
    { userId: "u_malika", title: "Print va tekstil dizayner", specialties: ["print"], skills: ["print-dizayn", "illustrator", "eskiz", "coreldraw"], verifiedSkills: ["print-dizayn", "illustrator"], styleDna: [{ style: "milliy", pct: 70 }, { style: "avangard", pct: 30 }], level: "middle", rateFrom: 5_000_000, rateTo: 12_000_000, available: true, views: 1540, onTime: 89, activity: activity(41, 0.75), covers: ["ikat", "ikatDress", "silk", "trio", "paper"], pastOrders: 11 },
    { userId: "u_sardor", title: "3D fashion dizayner (CLO)", specialties: ["3d"], skills: ["clo-3d", "tech-pack", "grading", "marvelous", "browzwear"], verifiedSkills: ["clo-3d", "tech-pack"], styleDna: [{ style: "streetwear", pct: 50 }, { style: "sport", pct: 30 }, { style: "minimalizm", pct: 20 }], level: "middle", rateFrom: 5_000_000, rateTo: 9_000_000, available: false, views: 702, onTime: 97, activity: activity(53, 0.7), covers: ["knit", "studio", "denim", "paper", "weave"], pastOrders: 10 },
    { userId: "u_nigora", title: "Kashta va zardo‘zlik ustasi", specialties: ["kashta"], skills: ["kashta", "eskiz", "wilcom"], verifiedSkills: ["kashta", "wilcom"], styleDna: [{ style: "milliy", pct: 80 }, { style: "klassika", pct: 20 }], level: "senior", rateFrom: 7_000_000, rateTo: 20_000_000, available: true, views: 845, onTime: 92, activity: activity(67, 0.6), covers: ["silk", "ikat", "look", "trio", "pleat"], pastOrders: 26 },
    { userId: "u_bekzod", title: "Streetwear dizayner", specialties: ["fashion", "print"], skills: ["eskiz", "print-dizayn", "illustrator"], verifiedSkills: ["illustrator"], styleDna: [{ style: "streetwear", pct: 70 }, { style: "avangard", pct: 30 }], level: "junior", rateFrom: 3_000_000, rateTo: 6_000_000, available: true, views: 488, onTime: 90, activity: activity(71, 0.6), covers: ["denim", "knit", "paper", "studio", "weave"], pastOrders: 4 },
    { userId: "u_kamola", title: "Stilist", specialties: ["stilist"], skills: ["stilistika", "eskiz"], verifiedSkills: ["stilistika"], styleDna: [{ style: "klassika", pct: 40 }, { style: "romantik", pct: 30 }, { style: "minimalizm", pct: 30 }], level: "middle", rateFrom: 2_500_000, rateTo: 5_000_000, available: true, views: 563, onTime: 98, activity: activity(83, 0.65), covers: ["look", "silk", "pleat", "studio", "linen"], pastOrders: 14 },
    { userId: "u_otabek", title: "Trikotaj dizayneri", specialties: ["trikotaj", "texnik"], skills: ["trikotaj", "tech-pack", "grading", "gemini-cad"], verifiedSkills: ["trikotaj", "tech-pack"], styleDna: [{ style: "sport", pct: 40 }, { style: "minimalizm", pct: 40 }, { style: "klassika", pct: 20 }], level: "middle", rateFrom: 5_000_000, rateTo: 9_000_000, available: true, views: 470, onTime: 93, activity: activity(97, 0.65), covers: ["knit", "weave", "linen", "paper", "studio"], pastOrders: 11 },
    { userId: "u_zarina", title: "Fashion dizayner · Talaba", specialties: ["fashion"], skills: ["eskiz", "illustrator"], verifiedSkills: [], styleDna: [{ style: "avangard", pct: 50 }, { style: "milliy", pct: 50 }], level: "talaba", rateFrom: 1_000_000, rateTo: 3_000_000, available: true, views: 120, onTime: 100, activity: activity(101, 0.45), covers: ["ikatDress", "paper", "pleat", "ikat", "silk"], pastOrders: 0 },
  ];

  // Fixed-price packages (Asosiy / Standart / Pro) per specialty, scaled to each designer's rate:
  // a stylist sells looks, a kashta master DST files, a 3D designer CLO models (see components/portfolio/options).
  for (const dp of designers) dp.packages = defaultPackages(dp.userId, dp.rateFrom, dp.specialties);

  // LinkedIn-style experience timeline (fictional demo data).
  const TTYSI = "Toshkent to‘qimachilik va yengil sanoat instituti";
  const XP: Record<string, { xp: ExperienceItem[]; languages: string[] }> = {
    u_dilnoza: {
      languages: ["O‘zbek", "Rus", "Ingliz (B1)"],
      xp: [
        { id: "x_d1", kind: "ish", title: "Mustaqil texnik dizayner", org: "ANDOZA", from: "2025-09", note: "Fabrikalar uchun tech pack, andoza va grading. 3 ta buyurtmachi." },
        { id: "x_d2", kind: "ish", title: "Konstruktor-modelyer", org: "Chirchiq tikuv fabrikasi", from: "2019", to: "2025", note: "Eksport partiyalari uchun andoza va o‘lcham jadvali." },
        { id: "x_d3", kind: "talim", title: "Bakalavr, kiyim konstruksiyasi", org: TTYSI, from: "2015", to: "2019" },
        { id: "x_d4", kind: "sertifikat", title: "CLO 3D: mahorat sinovi", org: "ANDOZA sinovlari", from: "2026-05" },
      ],
    },
    u_jasur: {
      languages: ["O‘zbek", "Rus", "Tojik"],
      xp: [
        { id: "x_j1", kind: "ish", title: "Bosh konstruktor", org: "Samarqand Libos sexi", from: "2014", note: "Erkaklar ko‘ylagi va palto andozalari, Gerber AccuMark." },
        { id: "x_j2", kind: "ish", title: "Konstruktor", org: "Urgut tikuv korxonasi", from: "2010", to: "2014" },
        { id: "x_j3", kind: "talim", title: "Texnolog-konstruktor", org: "Samarqand yengil sanoat kolleji", from: "2007", to: "2010" },
        { id: "x_j4", kind: "sertifikat", title: "Gerber AccuMark kursi", org: "Gerber o‘quv markazi", from: "2016" },
      ],
    },
    u_madina: {
      languages: ["O‘zbek", "Ingliz (B2)"],
      xp: [
        { id: "x_m1", kind: "ish", title: "Fashion dizayner", org: "Lola Boutique (demo)", from: "2025-06", note: "Kapsula kolleksiyalar va lookbook eskizlari." },
        { id: "x_m2", kind: "tanlov", title: "Bahorgi ko‘ylaklar eskizi, 2-o‘rin", org: "Yosh dizaynerlar tanlovi", from: "2026-03" },
        { id: "x_m3", kind: "talim", title: "Bakalavr, kostyum dizayni", org: TTYSI, from: "2021", to: "2025" },
      ],
    },
    u_malika: {
      languages: ["O‘zbek", "Rus", "Ingliz (B1)"],
      xp: [
        { id: "x_k1", kind: "ish", title: "Print dizayner", org: "Oydin Atelier (demo)", from: "2023", note: "Atlas va adras naqshlarini raqamli printga ko‘chirish." },
        { id: "x_k2", kind: "ish", title: "Naqsh chizuvchi", org: "Buxoro atlas ustaxonasi", from: "2019", to: "2023" },
        { id: "x_k3", kind: "talim", title: "Amaliy san’at", org: "Buxoro davlat universiteti", from: "2015", to: "2019" },
      ],
    },
    u_sardor: {
      languages: ["O‘zbek", "Rus", "Ingliz (B2)"],
      xp: [
        { id: "x_s1", kind: "ish", title: "3D dizayner", org: "Masofaviy, Yevropa brendlari", from: "2023", note: "CLO 3D va Browzwear’da raqamli namunalar." },
        { id: "x_s2", kind: "sertifikat", title: "CLO 3D Specialist", org: "CLO Virtual Fashion", from: "2023" },
        { id: "x_s3", kind: "talim", title: "Dizayn", org: TTYSI, from: "2018", to: "2022" },
      ],
    },
    u_nigora: {
      languages: ["O‘zbek", "Tojik"],
      xp: [
        { id: "x_n1", kind: "ish", title: "Zardo‘zlik ustasi", org: "O‘z ustaxonasi, Buxoro", from: "2012", note: "To‘y liboslari va milliy kamzullar uchun qo‘l kashtasi." },
        { id: "x_n2", kind: "tanlov", title: "Hunarmandlar ko‘rgazmasi, diplom", org: "Buxoro hunarmandlar uyushmasi", from: "2022" },
      ],
    },
    u_bekzod: {
      languages: ["O‘zbek", "Rus", "Ingliz (B1)"],
      xp: [
        { id: "x_b1", kind: "ish", title: "Grafik va print dizayner", org: "«Chilonzor» streetwear loyihasi", from: "2025" },
        { id: "x_b2", kind: "talim", title: "Grafik dizayn kursi", org: "Toshkent IT Park akademiyasi", from: "2024", to: "2025" },
      ],
    },
    u_kamola: {
      languages: ["O‘zbek", "Rus", "Ingliz (C1)"],
      xp: [
        { id: "x_ka1", kind: "ish", title: "Stilist", org: "Mustaqil, kampaniya va lookbook", from: "2021", note: "Brendlar uchun 40+ syomka." },
        { id: "x_ka2", kind: "talim", title: "Stilistika kursi", org: "Moda va dizayn maktabi", from: "2020", to: "2021" },
      ],
    },
    u_otabek: {
      languages: ["O‘zbek", "Rus"],
      xp: [
        { id: "x_o1", kind: "ish", title: "Trikotaj texnologi", org: "Qo‘qon Trikotaj (demo)", from: "2018", to: "2025", note: "Mashina to‘quvi uchun tech pack va o‘lcham jadvali." },
        { id: "x_o2", kind: "ish", title: "Mustaqil trikotaj dizayneri", org: "ANDOZA", from: "2025-12" },
        { id: "x_o3", kind: "talim", title: "Trikotaj texnologiyasi", org: "Namangan muhandislik-texnologiya instituti", from: "2014", to: "2018" },
      ],
    },
    u_zarina: {
      languages: ["O‘zbek", "Ingliz (B1)"],
      xp: [
        { id: "x_z1", kind: "talim", title: "3-kurs talabasi, kostyum dizayni", org: TTYSI, from: "2024" },
        { id: "x_z2", kind: "tanlov", title: "Talabalar ko‘rgazmasi ishtirokchisi", org: "Toshkent moda haftaligi, yosh dizaynerlar", from: "2026-10" },
      ],
    },
  };
  for (const dp of designers) {
    const x = XP[dp.userId];
    if (x) {
      dp.experience = x.xp;
      dp.languages = x.languages;
    }
  }

  const companies: CompanyProfile[] = [
    { userId: "c_bahor", kind: "fabrika", about: "Eksportga ishlaydigan tikuv fabrikasi, 400 ishchi. 2027-yilda o‘z kolleksiyasini chiqaradi.", balance: 48_000_000 },
    { userId: "c_oydin", kind: "brend", about: "Milliy motivli zamonaviy ayollar brendi, 2 ta do‘kon.", balance: 30_000_000 },
    { userId: "c_qoqon", kind: "fabrika", about: "Trikotaj va bolalar kiyimi fabrikasi.", balance: 22_000_000 },
    { userId: "c_shahlo", kind: "shaxsiy", about: "To‘y libosi uchun dizayner va zardo‘z qidiryapman.", balance: 12_000_000 },
    { userId: "c_lola", kind: "dokon", about: "Onlayn butik, 60 ming obunachi.", balance: 9_000_000 },
  ];

  // ---------- projects + stages ----------
  const projects: Project[] = [];
  const stages: Stage[] = [];
  const allStages: StageType[] = ["moodboard", "sketch", "flat", "techpack", "pattern", "sample", "lookbook"];
  const stageArt: Record<StageType, ArtVariant> = {
    moodboard: "ikat",
    sketch: "paper",
    flat: "paper",
    techpack: "paper",
    pattern: "paper",
    sample: "studio",
    lookbook: "look",
  };

  // Stage thumbnails with a fitting photo of their own. Everything else shows the stage drawing,
  // never a photo from someone else's card. Moodboards take up to 4 (generic inspiration shots).
  const stagePics: Record<string, Partial<Record<StageType, string[]>>> = {
    p_trench: { moodboard: ["mood-dome", "mood-orange-ikat", "ikat-back", "mood-model"], sketch: ["work-sketches"], sample: ["stand-ikat-coat"], lookbook: ["atlas-ikat-coat"] },
    p_bluzka: { moodboard: ["mannequin-silk", "work-beige-dress", "mood-olive", "mood-dome"], sketch: ["sketch-pair"], sample: ["stand-beige-dress"], lookbook: ["collab-beige-blouse"] },
    p_jasur_coat: { sample: ["mood-cream-coat"] },
    p_madina_dress: { moodboard: ["contest-puff", "terracotta-model", "mood-olive", "mood-dome"], sketch: ["spring-sketch"], sample: ["terracotta-dress"] },
    p_madina_navruz: { moodboard: ["mood-dome", "mood-orange-ikat", "contest-green", "trio-contest"], sketch: ["proj-sketch-pens"] },
    p_malika_atlas: { moodboard: ["mood-orange-ikat", "mood-dome", "work-ikat-back", "collab-handbag"], sample: ["stand-handbag"], lookbook: ["collab-ikat-jacket"] },
    p_malika_adras: { moodboard: ["mood-dome", "ikat-model-full", "mood-orange-ikat", "mood-olive"], sketch: ["kimono-sketch"] },
    p_sardor_hoodie: { sample: ["suzani-hoodie"] },
    p_nigora_toy: { moodboard: ["mood-dome", "work-ikat-back", "mood-olive", "mood-orange-ikat"], sample: ["gold-embroidery"], lookbook: ["embroidered-back"] },
    p_kamola_look: { moodboard: ["mood-model", "work-ikat-model", "mood-dome", "mood-orange-ikat"], sketch: ["designer-sketch"], lookbook: ["ikat-arch"] },
    p_zarina_diplom: { moodboard: ["mood-dome", "mood-orange-ikat", "ikat-model-full", "mood-model"] },
  };

  /** `sealed`: the first N stages in order, or the exact stage types (a stylist has no flat or pattern). */
  function addProject(p: Omit<Project, "createdAt"> & { createdAt: string }, sealed: number | StageType[], client?: string) {
    projects.push(p);
    const start = new Date(p.createdAt).getTime();
    const types = typeof sealed === "number" ? allStages.slice(0, sealed) : sealed;
    const pics = stagePics[p.id] ?? {};
    types.forEach((type, i) => {
      const id = `${p.id}_${type}`;
      stages.push({
        id,
        projectId: p.id,
        type,
        art: stageArt[type],
        sha256: sha(id),
        createdAt: new Date(start + i * 6 * 86400000 + 9 * 3600000).toISOString(),
        approvedBy: client && i === types.length - 1 ? client : undefined,
        photos: pics[type],
      });
    });
  }

  addProject({ id: "p_trench", photo: "atlas-ikat-coat", designerId: "u_dilnoza", title: "Atlas trench", season: "AW26", category: "Ustki kiyim", fabric: "Atlas + paxta gabardin", client: "Bahor Tekstil (demo)", summary: "Klassik trench siluetiga atlas astar va yoqa. 5 o‘lcham, fabrikada 300 dona tikildi.", cover: "ikat", createdAt: d("2026-09-02") }, 7, "Bahor Tekstil (demo)");
  addProject({ id: "p_bluzka", photo: "collab-beige-blouse", designerId: "u_dilnoza", title: "Shoyi bluzka, 500 dona", season: "SS27", category: "Ayollar ko‘ylagi", fabric: "Tabiiy shoyi", client: "Oydin Atelier (demo)", summary: "Yengil shoyi bluzka, ikki xil yoqa varianti.", cover: "silk", createdAt: d("2026-06-10") }, 7, "Oydin Atelier (demo)");
  addProject({ id: "p_kardigan", photo: "", designerId: "u_dilnoza", title: "Trikotaj kardigan", season: "AW26", category: "Trikotaj", fabric: "Merino jun", summary: "Shaxsiy loyiha: katta to‘quvli kardigan.", cover: "knit", createdAt: d("2026-10-20") }, 4);
  addProject({ id: "p_jasur_shirt", photo: "", designerId: "u_jasur", title: "Erkaklar ko‘ylagi bazasi", season: "SS27", category: "Erkaklar ko‘ylagi", fabric: "Poplin", client: "Bahor Tekstil (demo)", cover: "linen", createdAt: d("2026-05-01") }, 7, "Bahor Tekstil (demo)");
  addProject({ id: "p_jasur_coat", photo: "mood-cream-coat", designerId: "u_jasur", title: "Palto andozasi, 6 o‘lcham", season: "AW26", category: "Ustki kiyim", fabric: "Jun", cover: "weave", createdAt: d("2026-08-12") }, 6);
  addProject({ id: "p_madina_dress", photo: "terracotta-dress", designerId: "u_madina", title: "Plisse ko‘ylak", season: "SS27", category: "Ayollar ko‘ylagi", fabric: "Shifon", cover: "pleat", createdAt: d("2026-07-15") }, 6);
  addProject({ id: "p_madina_navruz", photo: "trio-stands", designerId: "u_madina", title: "«Navro‘z» kapsulasi", season: "SS27", category: "Kapsula kolleksiya", fabric: "Atlas, paxta", cover: "trio", createdAt: d("2026-10-01") }, 5);
  addProject({ id: "p_malika_atlas", photo: "proj-ikat-fabric", designerId: "u_malika", title: "Atlas naqsh: zamonaviy talqin", season: "SS27", category: "Print va naqsh", fabric: "Shoyi, atlas", client: "Oydin Atelier (demo)", cover: "ikat", createdAt: d("2026-04-11") }, 7, "Oydin Atelier (demo)");
  addProject({ id: "p_malika_adras", photo: "kimono-render", designerId: "u_malika", title: "Adras ko‘ylak", season: "AW26", category: "Milliy libos", fabric: "Adras", cover: "ikatDress", createdAt: d("2026-09-21") }, 5);
  addProject({ id: "p_sardor_hoodie", photo: "suzani-hoodie", designerId: "u_sardor", title: "Oversize hudi, 3D", season: "AW26", category: "Ustki kiyim", fabric: "Futer", cover: "knit", createdAt: d("2026-08-01") }, 6);
  addProject({ id: "p_nigora_toy", photo: "gold-embroidery", designerId: "u_nigora", title: "Zardo‘zi to‘y kamzuli", season: "AW26", category: "To‘y libosi", fabric: "Baxmal, oltin ip", cover: "silk", createdAt: d("2026-06-01") }, 7);
  addProject({ id: "p_bekzod_street", photo: "pomegranate-denim", designerId: "u_bekzod", title: "«Chilonzor» streetwear drop", season: "AW26", category: "Kapsula kolleksiya", fabric: "Denim, futer", cover: "denim", createdAt: d("2026-09-09") }, 5);
  addProject({ id: "p_kamola_look", photo: "ikat-arch", designerId: "u_kamola", title: "Lookbook: kuz kampaniyasi", season: "AW26", category: "Stilistika", cover: "look", createdAt: d("2026-09-15") }, ["moodboard", "sketch", "lookbook"]);
  addProject({ id: "p_otabek_kids", photo: "", designerId: "u_otabek", title: "Bolalar trikotaj to‘plami", season: "AW26", category: "Bolalar kiyimi", fabric: "Paxta trikotaj", client: "Qo‘qon Trikotaj (demo)", cover: "knit", createdAt: d("2026-07-01") }, 7, "Qo‘qon Trikotaj (demo)");
  addProject({ id: "p_zarina_diplom", photo: "ikat-kimono", designerId: "u_zarina", title: "Kurs ishi: avangard chopon", season: "SS27", category: "Milliy libos", fabric: "Atlas", cover: "ikatDress", createdAt: d("2026-11-01") }, 2);

  // ---------- briefs ----------
  const briefs: Brief[] = [
    { id: "b_dress", companyId: "c_bahor", title: "Yozgi ayollar ko‘ylagi · 500 dona", rawText: "Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin.", category: "Ayollar ko‘ylagi", season: "SS27", fabric: "100% paxta, poplin", quantity: 500, sizes: ["S", "M", "L", "XL"], deadline: "2027-05-31", deliverables: ["3 eskiz", "Tech pack", "Grading", "1 namuna"], budgetFrom: 7_000_000, budgetTo: 10_000_000, skills: ["tech-pack", "grading"], styles: ["minimalizm"], sampleBy: "partner", ipOwner: "buyurtmachi", status: "open", cover: "silk", aiFilled: true, createdAt: d("2026-12-09") },
    { id: "b_atlas", companyId: "c_oydin", title: "Atlas naqshli kapsula, 6 look", rawText: "Navro‘zga 6 ta obrazdan iborat atlas naqshli kapsula kolleksiya kerak.", category: "Kapsula kolleksiya", season: "SS27", fabric: "Atlas, shoyi", quantity: 120, sizes: ["XS", "S", "M", "L"], deadline: "2027-03-01", deliverables: ["Moodboard", "6 eskiz", "Print fayllari", "Tech pack"], budgetFrom: 12_000_000, budgetTo: 15_000_000, skills: ["print-dizayn", "eskiz", "tech-pack"], styles: ["milliy", "romantik"], sampleBy: "company", ipOwner: "dizayner", status: "open", cover: "ikat", aiFilled: true, createdAt: d("2026-12-07") },
    { id: "b_kids", companyId: "c_qoqon", title: "Bolalar trikotaj to‘plami", category: "Bolalar kiyimi", season: "AW27", fabric: "Paxta trikotaj", quantity: 2000, sizes: ["92", "98", "104", "110", "116"], deadline: "2027-04-15", deliverables: ["4 eskiz", "Tech pack", "Grading"], budgetFrom: 8_000_000, budgetTo: 11_000_000, skills: ["trikotaj", "tech-pack", "grading"], styles: ["sport", "minimalizm"], sampleBy: "company", status: "open", cover: "knit", aiFilled: false, createdAt: d("2026-12-05") },
    { id: "b_lookbook", companyId: "c_lola", title: "Bahorgi lookbook uchun stilist", category: "Stilistika", season: "SS27", fabric: "—", quantity: 1, sizes: [], deadline: "2027-02-10", deliverables: ["12 obraz", "Syomka kuni stilistika"], budgetFrom: 3_000_000, budgetTo: 4_000_000, skills: ["stilistika"], styles: ["romantik", "klassika"], sampleBy: "company", status: "open", cover: "look", aiFilled: false, createdAt: d("2026-12-10") },
    { id: "b_shirt", companyId: "c_bahor", title: "Erkaklar ko‘ylagi: grading S–XXL", category: "Erkaklar ko‘ylagi", season: "SS27", fabric: "Poplin", quantity: 800, sizes: ["S", "M", "L", "XL", "XXL"], deadline: "2027-01-20", deliverables: ["Eskiz", "Tech pack + andoza", "Namuna"], budgetFrom: 8_000_000, budgetTo: 9_000_000, skills: ["andoza-dxf", "grading", "tech-pack"], styles: ["klassika", "minimalizm"], sampleBy: "partner", status: "in_progress", cover: "linen", aiFilled: true, createdAt: d("2026-11-20") },
    { id: "b_toy", companyId: "c_shahlo", title: "To‘y libosi: atlas va zardo‘zi", rawText: "Aprel boshidagi to‘yimga atlas va zardo‘zi elementli libos kerak, 1 dona, byudjet 8 mln atrofida.", category: "To‘y libosi", season: "SS27", fabric: "Atlas, baxmal", quantity: 1, sizes: ["Individual"], deadline: "2027-04-01", deliverables: ["2 eskiz", "O‘lcham olish", "Tikish nazorati"], budgetFrom: 6_000_000, budgetTo: 9_000_000, skills: ["eskiz", "kashta"], styles: ["milliy", "romantik"], sampleBy: "partner", status: "open", cover: "ikatDress", aiFilled: true, createdAt: d("2026-12-11") },
    { id: "b_kashta", companyId: "c_oydin", title: "To‘y libosi uchun zardo‘zi elementlar", category: "To‘y libosi", season: "AW27", fabric: "Baxmal", quantity: 20, sizes: ["Individual"], deadline: "2027-06-01", deliverables: ["Naqsh eskizi", "Kashta xaritasi", "1 namuna"], budgetFrom: 14_000_000, budgetTo: 18_000_000, skills: ["kashta", "eskiz"], styles: ["milliy", "klassika"], sampleBy: "company", status: "open", cover: "silk", aiFilled: false, createdAt: d("2026-12-01") },
  ];

  const proposals: Proposal[] = [
    { id: "pr_1", briefId: "b_dress", designerId: "u_dilnoza", price: 8_500_000, days: 21, message: "Ayollar ko‘ylagi bo‘yicha 500 donalik shoyi bluzka loyiham bor (Oydin Atelier qabul qilgan). Grading DXF formatda, namunani hamkor sexda kuzataman.", status: "pending", stage: "saralangan", createdAt: d("2026-12-10") },
    { id: "pr_2", briefId: "b_dress", designerId: "u_jasur", price: 9_800_000, days: 18, message: "Andoza va grading bo‘yicha 15 yillik tajriba. Gerber fayllari bilan topshiraman.", status: "pending", stage: "saralangan", createdAt: d("2026-12-10") },
    { id: "pr_3", briefId: "b_dress", designerId: "u_madina", price: 6_200_000, days: 25, message: "Uslubingiz menga juda yaqin. 3 eskizni bir haftada ko‘rsataman.", status: "pending", stage: "korildi", createdAt: d("2026-12-11") },
    { id: "pr_4", briefId: "b_atlas", designerId: "u_malika", price: 13_500_000, days: 30, message: "Atlas naqshlarini zamonaviy printga aylantirish mening asosiy yo‘nalishim.", status: "pending", stage: "korildi", createdAt: d("2026-12-08") },
    { id: "pr_5", briefId: "b_shirt", designerId: "u_dilnoza", price: 8_500_000, days: 30, message: "Grading S–XXL, DXF va PDF tech pack.", status: "accepted", createdAt: d("2026-11-21") },
    { id: "pr_7", briefId: "b_toy", designerId: "u_nigora", price: 8_200_000, days: 45, message: "Zardo‘zi elementlarni qo‘lda tikaman, ikki marta kiyib ko‘rish bilan.", status: "pending", stage: "yangi", createdAt: d("2026-12-12") },
    { id: "pr_8", briefId: "b_toy", designerId: "u_madina", price: 7_000_000, days: 40, message: "Romantik siluet va atlas: 2 eskizni 5 kunda ko‘rsataman.", status: "pending", stage: "korildi", createdAt: d("2026-12-12") },
    { id: "pr_6", briefId: "b_kids", designerId: "u_otabek", price: 9_500_000, days: 28, message: "Qo‘qon Trikotaj bilan avval ishlaganmiz, mashinalaringizni bilaman.", status: "pending", stage: "intervyu", createdAt: d("2026-12-06") },
  ];

  // Active contract: Bahor Tekstil × Dilnoza (shirt grading). 30% already paid.
  const contracts: Contract[] = [
    { id: "ct_shirt", briefId: "b_shirt", proposalId: "pr_5", designerId: "u_dilnoza", companyId: "c_bahor", total: 8_500_000, status: "active", ndaSigned: true, feePct: 5, createdAt: d("2026-11-22") },
  ];

  const shirtBrief = briefs.find((b) => b.id === "b_shirt");
  const shirtPlan = shirtBrief ? planForBrief(shirtBrief) : [];
  const milestones: Milestone[] = [
    { id: "m_1", contractId: "ct_shirt", order: 1, title: "Eskizlar", pct: 30, amount: 2_550_000, status: "paid", fileName: "eskiz_v2.png", sha256: sha("m_1"), submittedAt: d("2026-11-29"), paidAt: d("2026-11-30"), fee: 127_500 },
    // checklist from the order (grading S–XXL), like contracts created in the app
    { id: "m_2", contractId: "ct_shirt", order: 2, title: "Tech pack + andoza", pct: 40, amount: 3_400_000, status: "held", checklist: [...(shirtPlan[1]?.checklist ?? [])] },
    { id: "m_3", contractId: "ct_shirt", order: 3, title: "Namuna", pct: 30, amount: 2_550_000, status: "held" },
  ];

  const reviews: Review[] = [
    { id: "r_1", contractId: "ct_x0", designerId: "u_dilnoza", companyId: "c_bahor", rating: 5, text: "Tech pack shunchalik aniq ediki, birinchi namunadan o‘zgartirishsiz partiyaga chiqdik.", createdAt: d("2026-11-02") },
    { id: "r_2", contractId: "ct_x1", designerId: "u_dilnoza", companyId: "c_oydin", rating: 5, text: "Muddatdan 3 kun oldin topshirdi. Shoyi bilan ishlashni yaxshi biladi.", createdAt: d("2026-08-01") },
    { id: "r_3", contractId: "ct_x2", designerId: "u_dilnoza", companyId: "c_lola", rating: 4, text: "Sifatli ish, bitta o‘lchamni qayta ko‘rib chiqishga to‘g‘ri keldi.", createdAt: d("2026-05-14") },
    { id: "r_4", contractId: "ct_x3", designerId: "u_jasur", companyId: "c_bahor", rating: 5, text: "Andozalar millimetrgacha aniq.", createdAt: d("2026-06-20") },
    { id: "r_5", contractId: "ct_x4", designerId: "u_jasur", companyId: "c_qoqon", rating: 4, text: "Tajribali usta, muloqot biroz sekin.", createdAt: d("2026-03-20") },
    { id: "r_6", contractId: "ct_x5", designerId: "u_madina", companyId: "c_lola", rating: 5, text: "Eskizlari juda chiroyli, mijozlarimiz yoqtirdi.", createdAt: d("2026-09-30") },
    { id: "r_7", contractId: "ct_x6", designerId: "u_malika", companyId: "c_oydin", rating: 5, text: "Atlas printlari kolleksiyamizning yuzi bo‘ldi.", createdAt: d("2026-06-01") },
    { id: "r_8", contractId: "ct_x7", designerId: "u_otabek", companyId: "c_qoqon", rating: 5, text: "Trikotaj mashinalarimizga mos tech pack.", createdAt: d("2026-10-01") },
    { id: "r_9", contractId: "ct_x8", designerId: "u_nigora", companyId: "c_oydin", rating: 5, text: "Haqiqiy usta qo‘li.", createdAt: d("2026-07-07") },
    { id: "r_10", contractId: "ct_x9", designerId: "u_kamola", companyId: "c_lola", rating: 5, text: "Lookbook savdomizni oshirdi.", createdAt: d("2026-10-12") },
    { id: "r_11", contractId: "ct_x10", designerId: "u_sardor", companyId: "c_bahor", rating: 5, text: "3D namuna bilan 2 hafta tejadik.", createdAt: d("2026-09-02") },
  ];

  // Designers rate customers too (payment discipline, clarity of the brief).
  reviews.push(
    { id: "rc_1", contractId: "ct_h1", designerId: "u_dilnoza", companyId: "c_bahor", author: "designer", rating: 5, text: "Pul ish boshlanishidan oldin escrow’ga tushdi, har bosqich bir kunda qabul qilindi.", createdAt: d("2026-11-03") },
    { id: "rc_2", contractId: "ct_h2", designerId: "u_jasur", companyId: "c_bahor", author: "designer", rating: 5, text: "Buyurtma aniq, izohlar bitta ro‘yxatda keldi. Yana ishlayman.", createdAt: d("2026-06-22") },
    { id: "rc_3", contractId: "ct_h3", designerId: "u_malika", companyId: "c_oydin", author: "designer", rating: 4, text: "Qabul biroz cho‘zildi, lekin to‘lov o‘z vaqtida o‘tdi.", createdAt: d("2026-06-03") },
    { id: "rc_4", contractId: "ct_h4", designerId: "u_otabek", companyId: "c_qoqon", author: "designer", rating: 5, text: "Fabrika texnologi bilan to‘g‘ridan-to‘g‘ri gaplashish imkonini berishdi.", createdAt: d("2026-10-03") },
  );

  const products: Product[] = [
    { id: "pd_dress", designerId: "u_dilnoza", title: "Klassik ko‘ylak andozasi", type: "andoza", description: "A-siluet ko‘ylak, 2 xil yeng. Tikuv qo‘llanmasi bilan.", formats: ["PDF", "DXF"], sizes: "XS–XL", prices: { shaxsiy: 120_000, tijorat: 900_000, eksklyuziv: 6_000_000 }, cover: "paper", sales: 214, rating: 4.9, photo: "", createdAt: d("2026-03-01") },
    { id: "pd_atlas", designerId: "u_malika", title: "Atlas naqshlar to‘plami", type: "print", description: "12 ta seamless naqsh, har biri 6 rang variantida.", formats: ["TIFF", "PNG"], prices: { shaxsiy: 150_000, tijorat: 350_000, eksklyuziv: 4_500_000 }, cover: "ikat", sales: 57, rating: 4.8, photo: "proj-ikat-fabric", createdAt: d("2026-05-12") },
    { id: "pd_navruz", designerId: "u_madina", title: "«Navro‘z» kapsulasi", type: "kapsula", description: "3 model, cheklangan partiya. Hamkor sexda tikiladi.", formats: ["Tayyor kiyim"], sizes: "S–L", prices: { shaxsiy: 890_000 }, cover: "trio", sales: 42, rating: 4.9, preorder: { target: 100, current: 42, endsAt: "2026-12-26" }, photo: "trio-stands", createdAt: d("2026-11-25") },
    { id: "pd_techpack", designerId: "u_dilnoza", title: "Tech pack shabloni", type: "techpack-shablon", description: "Fabrikalar qabul qiladigan 14 varaqli tech pack shabloni.", formats: ["XLSX", "PDF"], prices: { shaxsiy: 90_000, tijorat: 250_000 }, cover: "paper", sales: 388, rating: 4.9, photo: "", createdAt: d("2026-02-02") },
    { id: "pd_hoodie", designerId: "u_bekzod", title: "Oversize hudi andozasi", type: "andoza", description: "Tushgan yelka, kenguru cho‘ntak.", formats: ["PDF", "DXF"], sizes: "S–XXL", prices: { shaxsiy: 150_000, tijorat: 1_100_000 }, cover: "paper", sales: 96, rating: 4.7, photo: "", createdAt: d("2026-07-07") },
    { id: "pd_3dtrench", designerId: "u_sardor", title: "CLO 3D trench modeli", type: "3d", description: "Tayyor 3D model, 4 rang varianti, avatarlar bilan.", formats: ["ZPRJ", "OBJ"], prices: { shaxsiy: 280_000, tijorat: 1_400_000 }, cover: "studio", sales: 31, rating: 4.8, photo: "", createdAt: d("2026-08-18") },
    { id: "pd_zardozi", designerId: "u_nigora", title: "Zardo‘zi naqshlar to‘plami", type: "print", description: "Buxoro zardo‘zligi motivlari, kashta mashinasi uchun.", formats: ["DST", "PNG"], prices: { shaxsiy: 420_000, tijorat: 1_800_000 }, cover: "silk", sales: 23, rating: 5, photo: "gold-embroidery", createdAt: d("2026-06-30") },
    { id: "pd_sweater", designerId: "u_otabek", title: "Trikotaj sviter andozasi", type: "andoza", description: "Raglan yeng, mashina to‘quvi uchun texnik xarita.", formats: ["PDF"], sizes: "S–XL", prices: { shaxsiy: 140_000, tijorat: 950_000 }, cover: "knit", sales: 64, rating: 4.8, photo: "", createdAt: d("2026-10-10") },
  ];

  const jobs: Job[] = [
    { id: "j_1", companyId: "c_bahor", title: "Texnik dizayner", type: "doimiy", city: "Toshkent", salary: "8–12 mln so‘m/oy", description: "O‘z kolleksiyamiz uchun tech pack, o‘lcham jadvallari va namuna nazorati.", skills: ["tech-pack", "grading"], createdAt: d("2026-12-04") },
    { id: "j_2", companyId: "c_oydin", title: "Fashion dizayn amaliyotchisi", type: "amaliyot", city: "Toshkent", salary: "Pullik, 3 oy", description: "Moodboard, eskiz va namuna jarayonida yordam.", skills: ["eskiz", "illustrator"], createdAt: d("2026-12-02") },
    { id: "j_3", companyId: "c_qoqon", title: "Konstruktor-modelyer", type: "doimiy", city: "Qo‘qon", salary: "7–9 mln so‘m/oy", description: "Bolalar trikotaji andozasi va grading.", skills: ["andoza-dxf", "grading", "trikotaj"], createdAt: d("2026-11-28") },
    { id: "j_4", companyId: "c_lola", title: "Print dizayner", type: "masofaviy", city: "Masofaviy", salary: "Loyiha asosida", description: "Har oy 4–6 ta print kolleksiya uchun.", skills: ["print-dizayn"], createdAt: d("2026-12-08") },
    { id: "j_5", companyId: "c_bahor", title: "3D dizayner (CLO)", type: "yarim-stavka", city: "Toshkent", salary: "5–6 mln so‘m/oy", description: "Fizik namunadan oldin 3D namuna.", skills: ["clo-3d"], createdAt: d("2026-12-06") },
  ];

  const challenges: Challenge[] = [
    { id: "ch_1", kind: "sinov", title: "2 soatda ko‘ylakka tech pack", skill: "tech-pack", minutes: 120, description: "Berilgan eskiz bo‘yicha 6 varaqli tech pack tayyorlang. O‘tganlar pasportga «Tech pack» belgisini oladi." },
    { id: "ch_2", kind: "sinov", title: "Grading: S dan XL gacha", skill: "grading", minutes: 90, description: "Bazaviy andozani 4 o‘lchamga gradatsiya qiling va DXF yuklang." },
    { id: "ch_3", kind: "tanlov", title: "Navro‘z 2027 kapsulasi", skill: "eskiz", description: "4 obrazdan iborat bahorgi kapsula. Har bir finalchiga haq to‘lanadi.", companyId: "c_oydin", prize: "Har finalchiga 1 mln, g‘olibga 10 mln so‘m", deadline: "2027-02-01" },
    { id: "ch_4", kind: "tanlov", title: "Atlas naqsh: zamonaviy talqin", skill: "print-dizayn", description: "Atlas naqshini erkaklar ko‘ylagi uchun printga aylantiring.", companyId: "c_bahor", prize: "Finalchilarga 500 ming, g‘olibga 6 mln so‘m", deadline: "2027-01-15" },
  ];

  const lessons: Lesson[] = [
    { id: "l_techpack", title: "Tech pack’da nima bo‘lishi shart", minutes: 6, skill: "tech-pack", challengeId: "ch_1", summary: "Fabrika sizdan nimani kutadi: chizma, BOM, POM va tikuv ko‘rsatmalari.", points: ["Old va orqa texnik chizma (flat), choklar belgilangan", "BOM: mato, furnitura, ip va yorliqlar ro‘yxati, sarfi bilan", "POM: o‘lcham nuqtalari, har razmer qiymati va ruxsat etilgan og‘ish", "Chok turlari va tikish ketma-ketligi", "Ranglar Pantone/TPX kodlari bilan"] },
    { id: "l_grading", title: "Grading: S dan XL gacha", minutes: 5, skill: "grading", challengeId: "ch_2", summary: "Bitta bazaviy andozadan butun razmer qatorini to‘g‘ri chiqarish.", points: ["Bazaviy razmerni tanlang (odatda M)", "Har razmer uchun o‘sish qadamlari jadvali", "Nazorat nuqtalari: ko‘krak, bel, son, yelka, uzunlik", "DXF formatda eksport qiling", "Namunani o‘lchab, jadval bilan solishtiring"] },
    { id: "l_pattern", title: "Grafis va Gemini’da andoza", minutes: 6, skill: "andoza-dxf", summary: "Konstruktor fabrikaga topshiradigan DXF qanday bo‘lishi kerak.", points: ["Asosiy chizma o‘lchamlari jadvalga tayanadi", "Chok haqini alohida kontur bilan qo‘shing", "Nadsechka va ip yo‘nalishini belgilang", "Har detalga nom va razmer yozing", "DXF/AAMA eksportidan keyin qayta ochib tekshiring"] },
    { id: "l_color", title: "Rang uyg‘unligi: 60-30-10", minutes: 4, skill: "eskiz", summary: "Kolleksiyada ranglarni muvozanatlash qoidasi.", points: ["60% asosiy rang, 30% ikkinchi, 10% aksent", "Milliy naqshni aksent sifatida bering", "Mato namunasini kunduzgi yorug‘da tekshiring"] },
    { id: "l_portfolio", title: "Biznes uchun portfolio", minutes: 5, summary: "Fabrika rahbari 10 soniyada nimani ko‘rishi kerak.", points: ["Har ishda jarayonni ko‘rsating: eskizdan namunagacha", "Fayllar isbot bo‘ladi: DXF, tech pack PDF", "Natijani yozing: nechta dona tikildi, kim qabul qildi", "3–5 ta kuchli ish 30 ta o‘rtacha ishdan yaxshiroq"] },
    { id: "l_ip", title: "Mualliflik va to‘lov xavfsizligi", minutes: 6, summary: "Dizayningizni to‘lovsiz olib ketishlaridan qanday himoyalanasiz.", points: ["Mualliflik huquqi asar yaratilgan paytdan paydo bo‘ladi", "Mulk faqat kelishuv va to‘liq to‘lovdan keyin o‘tadi", "To‘lovgacha asl faylni bermang: faqat suv belgili ko‘rinish", "Har faylni muhrlang: SHA-256 va vaqt", "Litsenziya turlarini farqlang: shaxsiy, tijorat, eksklyuziv"] },
  ];

  const mentorReviews: MentorReview[] = [
    { id: "mr_1", designerId: "u_madina", mentorId: "u_jasur", projectId: "p_madina_dress", request: "Plisse ko‘ylak andozasi fabrikaga tayyormi?", status: "done", text: "Eskiz kuchli. Tech pack’da POM jadvali yo‘q, plisse uchun mato sarfini BOM’ga qo‘shing. Andozada chok haqini alohida kontur qiling.", createdAt: d("2026-11-20"), doneAt: d("2026-11-22") },
    { id: "mr_2", designerId: "u_zarina", projectId: "p_zarina_diplom", request: "Kurs ishim uchun jarayon kartasini ko‘rib bering", status: "requested", createdAt: d("2026-12-10") },
  ];

  const notifications: Notification[] = [
    { id: "n_1", userId: "u_dilnoza", text: "Bahor Tekstil sizni «Yozgi ayollar ko‘ylagi» buyurtmasiga taklif qildi", href: "/briefs/view?id=b_dress", read: false, createdAt: d("2026-12-10") },
    { id: "n_2", userId: "u_dilnoza", text: "«Eskizlar» qabul qilindi: 2 422 500 so‘m o‘tdi (komissiya 5%: 127 500 so‘m)", href: "/contracts/view?id=ct_shirt", read: true, createdAt: d("2026-11-30") },
    { id: "n_4", userId: "c_shahlo", text: "«To‘y libosi» buyurtmangizga 2 ta ariza keldi", href: "/briefs/view?id=b_toy", read: false, createdAt: d("2026-12-12") },
    { id: "n_3", userId: "c_bahor", text: "«Yozgi ayollar ko‘ylagi» buyurtmasiga 3 ta ariza keldi", href: "/briefs/view?id=b_dress", read: false, createdAt: d("2026-12-11") },
  ];

  // Demo sign-in: <first-name>@demo.andoza / demo1234 for every seeded account.
  const credentials: Credential[] = users.map((u) => {
    const email = `${u.slug.split("-")[0]}@${DEMO_EMAIL_DOMAIN}`;
    u.email = email;
    const salt = `seed-${u.id}`;
    return { userId: u.id, email, salt, hash: hashPassword(DEMO_PASSWORD, salt) };
  });

  return {
    users,
    credentials,
    designers,
    companies,
    projects,
    stages,
    briefs,
    proposals,
    contracts,
    milestones,
    reviews,
    products,
    orders: [],
    jobs,
    applications: [],
    challenges,
    challengeEntries: [],
    lessons,
    lessonProgress: [{ id: "lp_1", lessonId: "l_techpack", designerId: "u_madina", completedAt: d("2026-11-15") }],
    mentorReviews,
    notifications,
  };
}
