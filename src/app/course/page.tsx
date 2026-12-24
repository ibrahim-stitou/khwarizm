import type { Metadata } from "next";
import { Course } from "@/components/course/Course";
import { CHAPTERS } from "@/lib/course";
import { readChapter } from "@/lib/courseFiles";

export const metadata: Metadata = {
  title: "Data structures & algorithms in Python: the interactive course",
  description: "A free course in English and French you can run: 36 chapters, 52 problems to solve in the browser, live diagrams and interview prep. Also as a 108-page PDF.",
  alternates: { canonical: "/course/" },
};

export default function Page() {
  // Chapter → numbers of the problems to solve in it.
  const problems = Object.fromEntries(CHAPTERS.map((ch) => [ch.n, readChapter(ch.n).en.flatMap((b) => (b.k === "problem" ? [b.n] : []))]));
  return <Course problems={problems} />;
}
