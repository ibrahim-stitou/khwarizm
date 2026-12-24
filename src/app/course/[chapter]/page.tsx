import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Chapter } from "@/components/course/Chapter";
import { CHAPTERS, chapterHref, chapterSlug } from "@/lib/course";
import { readChapter } from "@/lib/courseFiles";

// Static export: one HTML page per chapter, carrying its text in both languages.
export const dynamicParams = false;
export function generateStaticParams() {
  return CHAPTERS.map((ch) => ({ chapter: chapterSlug(ch) }));
}

type Props = { params: Promise<{ chapter: string }> };
const find = async (params: Props["params"]) => {
  const { chapter } = await params;
  return CHAPTERS.find((ch) => chapterSlug(ch) === chapter);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ch = await find(params);
  if (!ch) return {};
  const lead = readChapter(ch.n).en.find((b) => b.k === "lead");
  return {
    title: ch.title.en,
    description: lead?.k === "lead" ? lead.t.replace(/\*\*|`/g, "") : undefined,
    alternates: { canonical: chapterHref(ch) },
  };
}

export default async function Page({ params }: Props) {
  const ch = await find(params);
  if (!ch) notFound();
  return <Chapter key={ch.n} n={ch.n} text={readChapter(ch.n)} />;
}
