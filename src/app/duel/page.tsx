import type { Metadata } from "next";
import { DUELS } from "@/duels";
import { DuelArena } from "@/components/duel/DuelArena";

export const metadata: Metadata = {
  title: "Duel mode",
  description: "Two data structures, the same requests, real costs side by side: array vs linked list, BST vs AVL, chaining vs probing.",
};

export default function Page() {
  return <DuelArena id={DUELS[0]!.id} />;
}
