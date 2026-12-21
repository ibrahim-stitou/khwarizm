import { getStructure } from "@/structures/registry";
import { OG_SIZE, ogCard } from "@/lib/og";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "StructuraFlow: data structures you can touch";

export default function Image() {
  const bst = getStructure("bst");
  return ogCard({
    title: "Data structures you can touch",
    subtitle: "Watch every step, predict the next one, feel the real cost. Free and open source.",
    badge: "10 structures · missions · EN · FR",
    scene: bst ? bst.render(bst.create(bst.defaultSeed)) : undefined,
  });
}
