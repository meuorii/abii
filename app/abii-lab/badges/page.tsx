import type { Metadata } from "next";
import { BadgeLab } from "./badge-lab";

export const metadata: Metadata = {
  title: "Animated badge examples",
  robots: { index: false, follow: false },
};

export default function BadgeLabPage() {
  return <BadgeLab />;
}
