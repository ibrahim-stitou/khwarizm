"use client";

import { Quiz } from "@/components/quiz/Quiz";
import { getStructure } from "@/structures/registry";

/** Client boundary: structure modules contain functions, so they're resolved here. */
export function QuizRoute({ slug }: { slug: string }) {
  const structure = getStructure(slug);
  if (!structure) return null;
  return <Quiz key={slug} structure={structure} />;
}
