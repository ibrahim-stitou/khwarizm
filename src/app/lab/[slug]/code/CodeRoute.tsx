"use client";

import { CodeLab } from "@/components/code/CodeLab";
import { getStructure } from "@/structures/registry";

/** Client boundary: structure modules contain functions, so they're resolved here. */
export function CodeRoute({ slug }: { slug: string }) {
  const structure = getStructure(slug);
  if (!structure) return null;
  return <CodeLab key={slug} structure={structure} />;
}
