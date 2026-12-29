import type { Metadata } from "next";
import { AbiiLab } from "./abii-lab";

export const metadata: Metadata = {
  title: "Abii animation examples",
  robots: { index: false, follow: false },
};

export default function AbiiLabPage() {
  return <AbiiLab />;
}
