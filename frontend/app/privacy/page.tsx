import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: { absolute: "Privacy Policy — GetStrength Gym" },
  description: "How GetStrength Gym in Penrose, Auckland collects, uses and stores personal information.",
  alternates: { canonical: "/privacy/" },
};

export default function Privacy() {
  return <LegalPage doc="privacy" title="Privacy policy" />;
}
