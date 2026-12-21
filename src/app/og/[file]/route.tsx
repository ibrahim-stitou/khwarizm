import { STRUCTURES, getStructure } from "@/structures/registry";
import { ogCard } from "@/lib/og";

// Real .png files in the static export (no trailing-slash redirect, correct content type).
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ file: "home.png" }, ...STRUCTURES.map((s) => ({ file: `${s.meta.slug}.png` }))];
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const s = getStructure(file.replace(/\.png$/, ""));
  if (!s) {
    const bst = getStructure("bst");
    return ogCard({
      title: "Data structures you can touch",
      subtitle: "Watch every step, predict the next one, feel the real cost. Free and open source.",
      badge: "10 structures · missions · EN · FR",
      scene: bst ? bst.render(bst.create(bst.defaultSeed)) : undefined,
    });
  }
  return ogCard({
    title: s.meta.name.en,
    subtitle: s.meta.tagline.en,
    badge: `Interactive lab · ${s.challenges.length} missions`,
    scene: s.render(s.create(s.defaultSeed)),
  });
}
