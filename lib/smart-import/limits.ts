export const importLabels = {
  daily: "Daily imports per learner",
  fileMB: "Maximum file size (MB)",
  pages: "PDF pages",
  slides: "PowerPoint slides",
  cards: "Flashcards per import",
  concurrent: "Concurrent imports per learner",
  tokens: "Shared daily tokens",
  requests: "Shared daily requests",
} as const;

export type LimitKey = keyof typeof importLabels;
export type Limits = Record<LimitKey, number>;
export type ImportSettings = Limits & { enabled: boolean };
export const limitKeys = Object.keys(importLabels) as LimitKey[];
export const maxLimits: Limits = {
  daily: 3, fileMB: 4, pages: 100, slides: 100, cards: 100, concurrent: 1,
  tokens: 150_000, requests: 500,
};

export function minimum(key: LimitKey) {
  return key === "tokens" ? 8_000 : 1;
}

export function validLimit(key: LimitKey, value: unknown, caps: Limits): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum(key) && value <= caps[key];
}

export type ImportMetrics = {
  attempts: number;
  completed: number;
  generated: number;
  failed: number;
  tokens: number;
  reserved: number;
  requests: number;
  updatedAt: string;
  blockedUntil: string | null;
};

export type ImportSnapshot = {
  revision: number;
  values: ImportSettings;
  ceilings: Limits;
  config: { provider: string; model: string; ready: boolean };
  metrics: ImportMetrics | null;
};

export function budgetState(metrics: ImportMetrics | null, saved: Limits, now: number) {
  if (!metrics) return "unavailable";
  const timestamp = Date.parse(metrics.updatedAt);
  if (!Number.isFinite(timestamp) || now - timestamp >= 300_000 ||
      Math.floor(now / 86_400_000) !== Math.floor(timestamp / 86_400_000)) return "stale";
  if (metrics.blockedUntil && Date.parse(metrics.blockedUntil) > now) return "limited";
  if (metrics.requests >= saved.requests || saved.tokens - metrics.reserved < minimum("tokens")) return "exhausted";
  if (metrics.reserved >= saved.tokens * 0.9 || metrics.requests >= saved.requests * 0.9) return "low";
  return "healthy";
}
