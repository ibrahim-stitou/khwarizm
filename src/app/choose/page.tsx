import type { Metadata } from "next";
import { Choose } from "@/components/choose/Choose";

export const metadata: Metadata = {
  title: "Which data structure would you pick?",
  description: "Real problems, four candidate data structures, one best fit: undo, triage, autocomplete, GPS, rankings… Train the reflex interviews test, in English and French.",
  alternates: { canonical: "/choose/" },
};

export default function Page() {
  return <Choose />;
}
