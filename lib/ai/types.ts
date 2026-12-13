import type { ArtVariant, IpOwner, Skill, Style } from "../types";

// Smart Brief (Aqlli brief) contract shared by the parser, the actions
// and the client form. Pure types: safe to import anywhere.

/** Everything the company can edit before publishing. Mirrors Brief minus ids/status. */
export interface BriefDraft {
  title: string;
  category: string;
  season: string;
  fabric: string;
  quantity: number;
  sizes: string[];
  deadline: string; // YYYY-MM-DD
  deliverables: string[];
  budgetFrom: number;
  budgetTo: number;
  skills: Skill[];
  styles: Style[];
  sampleBy: "company" | "partner";
  /** who owns the design after full payment */
  ipOwner: IpOwner;
  cover: ArtVariant;
}

export type DraftField = keyof BriefDraft;

/** Questions may target a real field or the pseudo-field "budget" (from–to pair). */
export type QuestionField = DraftField | "budget";

export interface BriefQuestion {
  field: QuestionField;
  text: string;
  /** value is a string: "company", "500", "2027-03-01", "7000000-10000000" … */
  options: { label: string; value: string }[];
}

/** A fragment of the company's sentence that produced a field (for the "reading" view). */
export interface Evidence {
  field: DraftField;
  /** exact substring of the raw text */
  quote: string;
  /** position in the raw text, -1 when unknown */
  start: number;
  /** human result, e.g. "SS27", "31-may, 2027" */
  result: string;
}

export interface ParsedBrief {
  fields: Partial<BriefDraft>;
  /** fields the AI decided (show the "AI" badge) */
  filled: DraftField[];
  /** fields that are a market estimate rather than something the company said */
  estimated: DraftField[];
  questions: BriefQuestion[];
  evidence: Evidence[];
  /** always the offline parser in the static build (no server to keep an API key) */
  source: "heuristic";
  ms: number;
}

export interface MatchPreview {
  designerId: string;
  slug: string;
  name: string;
  hue: number;
  title: string;
  level: string;
  city: string;
  available: boolean;
  score: number;
  reasons: string[];
  verified: string[];
}
