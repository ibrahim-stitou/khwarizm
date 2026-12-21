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
  if (!s) return {};
  const title = `${s.meta.name.en} · StructuraFlow`;
  return {
    title: s.meta.name.en,
    description: s.meta.tagline.en,
    openGraph: {
      type: "website",
      title,
      description: s.meta.tagline.en,
      url: `/lab/${slug}/`,
      images: [{ url: `/og/${slug}.png`, width: 1200, height: 630, alt: s.meta.name.en }],
    },
    twitter: { card: "summary_large_image", title, description: s.meta.tagline.en },
  };
}

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getStructure(slug)) notFound();
  return <LabRoute slug={slug} />;
}
