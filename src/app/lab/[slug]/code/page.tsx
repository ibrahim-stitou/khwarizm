import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STRUCTURES, getStructure } from "@/structures/registry";
import { CodeRoute } from "./CodeRoute";

export const dynamicParams = false;
export function generateStaticParams() {
  return STRUCTURES.map((s) => ({ slug: s.meta.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getStructure(slug);
  if (!s) return {};
  return {
    title: `Write a ${s.meta.name.en.toLowerCase()} yourself`,
    description: `Implement the ${s.meta.name.en.toLowerCase()} in JavaScript, right in your browser: ${s.exercises.length} exercises checked by tests, with hints and solutions.`,
    alternates: { canonical: `/lab/${slug}/code/` },
  };
}

export default async function CodePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getStructure(slug)) notFound();
  return <CodeRoute slug={slug} />;
}
