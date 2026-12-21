import type { Metadata } from "next";
import { CheatSheet } from "./CheatSheet";

export const metadata: Metadata = {
  title: "Big-O cheat sheet",
  description: "Best, average and worst-case cost of every operation on arrays, stacks, queues, linked lists, hash tables, trees, heaps, tries and graphs. Printable, in English and French.",
  alternates: { canonical: "/cheatsheet/" },
};

export default function Page() {
  return <CheatSheet />;
}
