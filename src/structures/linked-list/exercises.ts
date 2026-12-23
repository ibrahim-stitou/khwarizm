import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "list-reverse",
    title: { en: "Reverse the list", fr: "Inverser la liste" },
    prompt: {
      en: "Each node is `{ value, next }`, and the last `next` is `null`. Reverse the list by turning every `next` pointer around, and return the new head.",
      fr: "Chaque nœud est `{ value, next }`, et le dernier `next` vaut `null`. Inversez la liste en retournant chaque pointeur `next`, et renvoyez la nouvelle tête.",
    },
    entry: "reverseList",
    params: [{ name: "head", shape: "list" }],
    result: { shape: "list" },
    starter: `function reverseList(head) {
  // …
}
`,
    solution: `function reverseList(head) {
  let prev = null;
  while (head) {
    const next = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}
`,
    hints: [
      { en: "Walk the list with `prev` (starts at null) and the current node.", fr: "Parcourez la liste avec `prev` (null au départ) et le nœud courant." },
      { en: "Save `next` before you overwrite `head.next = prev`, or you lose the rest of the list.", fr: "Sauvez `next` avant d'écrire `head.next = prev`, sinon vous perdez la suite de la liste." },
    ],
    tests: [
      { args: [[1, 2, 3]], expected: [3, 2, 1] },
      { args: [[1, 2]], expected: [2, 1] },
      { args: [[4]], expected: [4] },
      { args: [[]], expected: [] },
    ],
  },
  {
    id: "list-remove",
    title: { en: "Remove every match", fr: "Supprimer chaque occurrence" },
    prompt: {
      en: "Remove every node whose `value` equals `value`, by relinking around it. Return the head (it may change).",
      fr: "Supprimez chaque nœud dont la `value` vaut `value`, en reliant par-dessus. Renvoyez la tête (elle peut changer).",
    },
    entry: "removeAll",
    params: [{ name: "head", shape: "list" }, { name: "value" }],
    result: { shape: "list" },
    starter: `function removeAll(head, value) {
  // …
}
`,
    solution: `function removeAll(head, value) {
  const dummy = { value: null, next: head };
  let cur = dummy;
  while (cur.next) {
    if (cur.next.value === value) cur.next = cur.next.next;
    else cur = cur.next;
  }
  return dummy.next;
}
`,
    hints: [
      { en: "To remove a node you must change the `next` of the node before it.", fr: "Pour retirer un nœud, il faut changer le `next` du nœud d'avant." },
      { en: "A dummy node in front of the head removes the special case of deleting the head.", fr: "Un nœud factice devant la tête évite le cas particulier où l'on supprime la tête." },
    ],
    tests: [
      { args: [[1, 2, 1, 3], 1], expected: [2, 3] },
      { args: [[1, 1], 1], expected: [] },
      { args: [[2, 3], 5], expected: [2, 3] },
      { args: [[4, 6, 6], 6], expected: [4] },
      { args: [[], 1], expected: [] },
    ],
  },
];
