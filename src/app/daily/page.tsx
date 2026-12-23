import type { Metadata } from "next";
import { DailyChallenge } from "@/components/daily/DailyChallenge";

export const metadata: Metadata = {
  title: "Daily data structures challenge",
  description: "Three quick rounds a day, the same for everyone: a concept question, the right structure for a real problem, and a generated puzzle to trace in your head. Keep your streak, in English and French.",
  alternates: { canonical: "/daily/" },
};

export default function Page() {
  return <DailyChallenge />;
}
