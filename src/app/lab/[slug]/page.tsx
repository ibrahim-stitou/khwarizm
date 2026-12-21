import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STRUCTURES, getStructure } from "@/structures/registry";
import { LabRoute } from "./LabRoute";

// Static export: one HTML page per registered structure.
export const dynamicParams = false;
export function generateStaticParams() {
  return STRUCTURES.map((s) => ({ slug: s.meta.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getStructure(slug);
  return s ? { title: s.meta.name.en, description: s.meta.tagline.en } : {};
}

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getStructure(slug)) notFound();
  return <LabRoute slug={slug} />;
}
