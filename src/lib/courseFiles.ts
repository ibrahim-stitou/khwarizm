import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locale } from "@/engine/types";
import type { Block } from "./courseContent";

/** Read at build time only: each chapter page then carries its own text. */
export const readChapter = (n: number): Record<Locale, Block[]> =>
  JSON.parse(readFileSync(join(process.cwd(), "src", "course", "chapters", `${String(n).padStart(2, "0")}.json`), "utf8"));
