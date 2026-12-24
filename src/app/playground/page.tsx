import type { Metadata } from "next";
import { Playground } from "@/components/playground/Playground";

export const metadata: Metadata = {
  title: "Code playground: Python, JavaScript, TypeScript and C++",
  description: "Write and run Python, JavaScript, TypeScript and C++ in your browser: no account, no install, nothing sent to a server. Compare the same data structure in four languages.",
  alternates: { canonical: "/playground/" },
};

export default function Page() {
  return <Playground />;
}
