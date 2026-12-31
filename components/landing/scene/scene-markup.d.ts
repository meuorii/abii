export type SceneName =
  | "home" | "features" | "blogs" | "support"
  | "organize" | "read" | "recall" | "celebrate"
  | "night" | "s1" | "s2" | "s3" | "cta" | "contact" | "notfound";

export function buildScene(name: SceneName): { viewBox: string; markup: string };
