// Shared by the form (browser) and the API route (server). The server re-checks
// everything; the browser checks only to give quick, friendly errors.

export const TYPES = ["photo", "story", "tree", "correction", "translation"] as const;
export type SubmissionType = (typeof TYPES)[number];

export const SHOW_LEVELS = ["name", "year", "full"] as const;
export type ShowLevel = (typeof SHOW_LEVELS)[number];

export const LIVING = ["yes", "no", "unsure"] as const;

export const LIMITS = {
  photos: 5,
  photoBytes: 1_200_000, // per photo, server cap
  photoTarget: 750_000, // per photo, what the browser shrinks to (5 x 750 KB fits the total)
  totalBytes: 4_000_000, // whole request stays under Vercel's 4.5 MB body limit
  photoMaxSide: 1600, // px, longest side after shrinking
  name: 120,
  relationship: 300,
  email: 254,
  phone: 40,
  title: 200,
  body: 10_000,
  suggested: 10_000,
  personField: 300,
  personNotes: 2_000,
};

export const SECTION_RE = /^[a-z0-9-]{1,40}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^[+()\d\s.-]{6,40}$/;

export type PersonRequest = {
  fullName: string;
  living: (typeof LIVING)[number];
  show: ShowLevel;
  consent: boolean;
  born: string;
  died: string;
  parents: string;
  spouse: string;
  notes: string;
};
