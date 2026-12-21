"use client";

import { Suspense } from "react";
import { Lab } from "@/components/lab/Lab";
import { getStructure } from "@/structures/registry";

/** Client boundary: structure modules contain functions, so they're resolved here. */
export function LabRoute({ slug }: { slug: string }) {
  const structure = getStructure(slug);
  if (!structure) return null;
  return (
    // useSearchParams (deep links) requires a Suspense boundary in static export.
    <Suspense>
      <Lab key={slug} structure={structure} />
    </Suspense>
  );
}
