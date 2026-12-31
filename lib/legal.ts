// Facts shown on the legal pages and checked at sign-up. Change TERMS_VERSION when the Terms or Privacy Policy change.
export const TERMS_VERSION = "2026-12-31";
export const LEGAL_UPDATED = "December 31, 2026";
export const LEGAL_CONTACT = "fontillaskian@gmail.com";
export const MINIMUM_AGE = 13;
export const AGE_GROUPS = ["13-17", "18+"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];
