import type { ArtVariant, StageType } from "./types";
import { withBase } from "./env";

// Photo pools for the generated covers. Every ArtVariant maps to a few real
// photos (public/images/photos). A seed (project id, brief id …) picks one, so
// two cards with the same variant don't show the same picture. If a variant has
// no photo, <Art> falls back to its CSS drawing.

export const ART_PHOTOS: Record<ArtVariant, string[]> = {
  studio: ["charcoal-suit", "mood-cream-coat", "sage-linen-dress", "ikat-back"],
  ikat: ["proj-ikat-fabric", "mood-orange-ikat", "stand-handbag", "collab-handbag"],
  ikatDress: ["atlas-ikat-coat", "kimono-render", "ikat-kimono", "ikat-model-full", "stand-ikat-coat", "ikat-arch", "collab-ikat-jacket"],
  pleat: ["terracotta-dress", "contest-puff", "terracotta-model"],
  weave: ["suzani-hoodie", "gold-embroidery", "embroidered-back", "work-ikat-back"],
  paper: ["spring-sketch", "kimono-sketch", "sketch-pair", "work-sketches", "proj-sketch-pens"],
  silk: ["mannequin-silk", "collab-beige-blouse", "stand-beige-dress", "work-beige-dress"],
  knit: ["suzani-hoodie", "contest-vest", "mood-olive"],
  look: ["work-ikat-model", "mood-model", "terracotta-model", "contest-green"],
  linen: ["sage-linen-dress", "stand-green-dress", "contest-green", "mood-olive"],
  denim: ["pomegranate-denim"],
  trio: ["trio-stands", "trio-contest"],
};

/** Where the interesting part of a photo is (object-position). Default keeps heads in frame. */
const FOCUS: Record<string, string> = {
  "atlas-ikat-coat": "50% 30%",
  "charcoal-suit": "50% 25%",
  "sage-linen-dress": "50% 30%",
  "terracotta-dress": "50% 30%",
  "pomegranate-denim": "50% 40%",
  "suzani-hoodie": "50% 50%",
  "spring-sketch": "50% 40%",
  "mood-model": "50% 20%",
  "ikat-model-full": "50% 20%",
  "stand-ikat-coat": "50% 15%",
};

export function photoUrl(name: string): string {
  return withBase(`/images/photos/${name}.jpg`);
}

export function photoFocus(name: string): string {
  return FOCUS[name] ?? "50% 35%";
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Photo name for a variant, picked by seed. */
export function artPhoto(variant: ArtVariant, seed = ""): string | undefined {
  const pool = ART_PHOTOS[variant];
  if (!pool?.length) return undefined;
  return pool[seed ? hash(seed) % pool.length : 0];
}

/** Stage thumbnails that read better as a photo than as a drawing. */
export const STAGE_PHOTOS: Partial<Record<StageType, string[]>> = {
  sketch: ["kimono-sketch", "spring-sketch", "sketch-pair", "designer-sketch"],
  sample: ["mannequin-silk", "stand-beige-dress", "stand-green-dress"],
  lookbook: ["work-ikat-model", "ikat-arch", "terracotta-model", "mood-model"],
};

export const MOODBOARD_PHOTOS = ["mood-dome", "mood-orange-ikat", "mood-olive", "mood-cream-coat"];

export function stagePhoto(type: StageType, seed = ""): string | undefined {
  const pool = STAGE_PHOTOS[type];
  if (!pool?.length) return undefined;
  return pool[seed ? hash(seed) % pool.length : 0];
}

/** Profile photos for a few demo personas (by display name). Others keep the initials avatar. */
const AVATARS: Record<string, string> = {
  "Jasur Toshmatov": "avatar-jasur-karimov",
  "Madina Rahimova": "avatar-malika-rahimova",
};

/** Wide studio shots for profile banners. */
const BANNERS: Record<string, string> = {
  "Jasur Toshmatov": "atelier-jasur-karimov",
  "Madina Rahimova": "atelier-malika-rahimova",
};

export function avatarPhoto(name: string): string | undefined {
  const n = AVATARS[name];
  return n ? photoUrl(n) : undefined;
}

export function bannerPhoto(name: string): string | undefined {
  const n = BANNERS[name];
  return n ? photoUrl(n) : undefined;
}

export const EXPO_PHOTO = "fashion-expo";
