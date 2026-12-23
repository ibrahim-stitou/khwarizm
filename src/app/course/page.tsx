import type { Metadata } from "next";
import { Course } from "@/components/course/Course";

export const metadata: Metadata = {
  title: "Data structures & algorithms in Python: the full course",
  description: "A free 108-page course in English and French: Big-O, arrays, hash tables, trees, heaps, graphs, union-find, sorting, DP and interview prep, each chapter linked to a lab you can play with.",
  alternates: { canonical: "/course/" },
};

export default function Page() {
  return <Course />;
}
