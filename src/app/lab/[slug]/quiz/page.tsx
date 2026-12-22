import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STRUCTURES, getStructure } from "@/structures/registry";
import { QuizRoute } from "./QuizRoute";

export const dynamicParams = false;
export function generateStaticParams() {
  return STRUCTURES.map((s) => ({ slug: s.meta.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getStructure(slug);
  if (!s) return {};
  return {
    title: `${s.meta.name.en} quiz`,
    description: `Check that you really master the ${s.meta.name.en.toLowerCase()}: ${s.quiz.length} questions with explanations, then spaced reviews so it sticks.`,
    alternates: { canonical: `/lab/${slug}/quiz/` },
  };
}

export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getStructure(slug)) notFound();
  return <QuizRoute slug={slug} />;
}
