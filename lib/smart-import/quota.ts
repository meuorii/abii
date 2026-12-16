
export const DAY = 86_400_000;
export const JOB_MS = 100_000;
export function collision(error: unknown) {
  return !!error && typeof error === "object" && "code" in error && error.code === 11000;
}
