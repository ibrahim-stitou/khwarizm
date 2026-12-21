import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DUELS, getDuel } from "@/duels";
import { DuelArena } from "@/components/duel/DuelArena";

export const dynamicParams = false;
export function generateStaticParams() {
  return DUELS.map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = getDuel((await params).id);
  return d ? { title: `Duel: ${d.title.en}`, description: d.question.en } : {};
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getDuel(id)) notFound();
  return <DuelArena id={id} />;
}
