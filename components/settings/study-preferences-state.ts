import { isIanaStudyTimezone, normalizeStudyTimezone } from "../../lib/badges/study-day";
import { fallbackTimezones } from "./timezone-fallback";

export const landingPages = [["/dashboard", "Dashboard"], ["/subjects", "My Subjects"], ["/review", "Review"], ["/progress", "Progress"]] as const;
export type Preferences = { targetSubjects: number; defaultLandingPage: string; subjectLayout: "grid" | "list"; studyTimezone: string };
export type StudyDraft = Omit<Preferences, "subjectLayout" | "targetSubjects"> & { targetSubjects: string };

export function studyDraft(settings?: Partial<Preferences> | null): StudyDraft {
  const landing = settings?.defaultLandingPage;
  return {
    targetSubjects: String(settings?.targetSubjects ?? 5),
    defaultLandingPage: landingPages.some(([value]) => value === landing) ? landing! : "/dashboard",
    studyTimezone: normalizeStudyTimezone(settings?.studyTimezone),
  };
}

export function validSubjectTarget(value: string) {
  return /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100;
}

export function sameStudyDraft(first: StudyDraft, second: StudyDraft) {
  return Number(first.targetSubjects) === Number(second.targetSubjects) &&
    first.defaultLandingPage === second.defaultLandingPage && first.studyTimezone === second.studyTimezone;
}

export function timezoneLabel(id: string) {
  return id === "UTC" ? "Coordinated Universal Time" : (id.split("/").at(-1) ?? id).replaceAll("_", " ");
}

export function studyTimezones(saved: string) {
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : fallbackTimezones;
  return Array.from(new Set(["UTC", ...(isIanaStudyTimezone(saved) ? [saved] : []), ...zones]));
}

export function searchTimezones(zones: string[], query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return zones;
  const results = zones.filter((id) => (timezoneLabel(id) + " " + id).toLowerCase().includes(term));
  // Intl enumerates primary zones but also accepts valid aliases that are not listed there.
  const entered = query.trim();
  if (!zones.some((id) => id.toLowerCase() === term) && /^[a-z][a-z0-9_+.-]*(?:\/[a-z0-9_+.-]+)*$/i.test(entered) && isIanaStudyTimezone(entered)) results.unshift(entered);
  return results;
}
