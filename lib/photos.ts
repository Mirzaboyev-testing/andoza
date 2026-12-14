import type { ArtVariant } from "./types";
import { withBase } from "./env";

// Photo pools for the generated covers. Every ArtVariant maps to a few real
// photos (public/images/photos). A seed (brief id, product id …) picks one, so
// two cards with the same variant don't show the same picture. If a variant has
// no photo, <Art> falls back to its CSS drawing.
//
// The pools hold only generic pictures: a photo that is some seeded project's
// cover (Project.photo) or a seeded stage photo (Stage.photos) belongs to that
// designer and is never handed to someone else's card, brief or product.

export const ART_PHOTOS: Record<ArtVariant, string[]> = {
  studio: ["charcoal-suit", "sage-linen-dress", "ikat-back"],
  ikat: ["mood-orange-ikat", "collab-handbag"],
  ikatDress: ["ikat-model-full", "mood-model"],
  pleat: ["contest-puff", "terracotta-model"],
  weave: ["work-ikat-back"],
  paper: [],
  silk: ["mannequin-silk", "work-beige-dress"],
  knit: [],
  look: ["work-ikat-model", "mood-model", "terracotta-model", "contest-green"],
  linen: ["sage-linen-dress", "stand-green-dress", "contest-green", "mood-olive"],
  denim: [],
  trio: ["trio-contest"],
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

/** Stable 0…n-1 index for a seed (e.g. to vary drawings between cards). */
export function seedIndex(seed: string, n: number): number {
  return n > 0 ? hash(seed) % n : 0;
}

/**
 * Profile photos for a few seeded demo personas, keyed by user id (not by name,
 * so a new account called "Madina Rahimova" keeps the initials avatar).
 */
const AVATARS: Record<string, string> = {
  u_jasur: "avatar-jasur-karimov",
  u_madina: "avatar-malika-rahimova",
};

/** Wide studio shots for profile banners, keyed by user id. */
const BANNERS: Record<string, string> = {
  u_jasur: "atelier-jasur-karimov",
  u_madina: "atelier-malika-rahimova",
};

export function avatarPhoto(userId: string): string | undefined {
  const n = AVATARS[userId];
  return n ? photoUrl(n) : undefined;
}

export function bannerPhoto(userId: string): string | undefined {
  const n = BANNERS[userId];
  return n ? photoUrl(n) : undefined;
}

export const EXPO_PHOTO = "fashion-expo";
