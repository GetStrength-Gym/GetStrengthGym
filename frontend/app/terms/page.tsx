import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: { absolute: "Terms and Conditions — GetStrength Gym" },
  description: "Membership terms and conditions for GetStrength Gym in Penrose, Auckland.",
  alternates: { canonical: "/terms/" },
};

export default function Terms() {
  return <LegalPage doc="terms" title="Terms and conditions" />;
}
