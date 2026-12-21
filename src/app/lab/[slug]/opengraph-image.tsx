import { STRUCTURES, getStructure } from "@/structures/registry";
import { OG_SIZE, ogCard } from "@/lib/og";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "StructuraFlow lab";

export function generateStaticParams() {
  return STRUCTURES.map((s) => ({ slug: s.meta.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getStructure(slug);
  if (!s) return ogCard({ title: "StructuraFlow", subtitle: "Data structures you can touch.", badge: "Open source" });
  const n = s.challenges.length;
  return ogCard({
    title: s.meta.name.en,
    subtitle: s.meta.tagline.en,
    badge: `Interactive lab · ${n} missions`,
    scene: s.render(s.create(s.defaultSeed)),
  });
}
