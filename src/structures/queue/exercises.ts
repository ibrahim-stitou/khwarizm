import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "queue-recent",
    title: { en: "Recent requests", fr: "Requêtes récentes" },
    prompt: {
      en: "`times` lists request times in milliseconds, in increasing order. For each request at time t, count the requests in the last 3 seconds, `[t − 3000, t]`. Return the counts.",
      fr: "`times` liste des heures de requêtes en millisecondes, croissantes. Pour chaque requête au temps t, comptez les requêtes des 3 dernières secondes, `[t − 3000, t]`. Renvoyez les comptes.",
    },
    entry: "countRecent",
    params: [{ name: "times" }],
    starter: `function countRecent(times) {
  // …
}
`,
    solution: `function countRecent(times) {
  const queue = [];
  const counts = [];
  for (const t of times) {
    queue.push(t);
    while (queue[0] < t - 3000) queue.shift();
    counts.push(queue.length);
  }
  return counts;
}
`,
    hints: [
      { en: "Keep the recent times in a queue: new ones enqueue at the back.", fr: "Gardez les heures récentes dans une file : les nouvelles entrent à l'arrière." },
      { en: "Old times leave from the front while they are older than t − 3000.", fr: "Les anciennes sortent par l'avant tant qu'elles sont avant t − 3000." },
    ],
    tests: [
      { args: [[1, 100, 3001, 3002]], expected: [1, 2, 3, 3] },
      { args: [[0, 3000, 3001, 6002]], expected: [1, 2, 2, 1] },
      { args: [[5000]], expected: [1] },
      { args: [[]], expected: [] },
    ],
  },
  {
    id: "queue-josephus",
    title: { en: "Last one standing", fr: "Le dernier debout" },
    prompt: {
      en: "`n` people numbered 1…n stand in a circle. Counting from person 1, every `k`-th person leaves. Return the number of the last person left.",
      fr: "`n` personnes numérotées 1…n forment un cercle. En comptant à partir de la personne 1, chaque `k`-ième personne sort. Renvoyez le numéro de la dernière personne restante.",
    },
    entry: "josephus",
    params: [{ name: "n" }, { name: "k" }],
    starter: `function josephus(n, k) {
  // …
}
`,
    solution: `function josephus(n, k) {
  const queue = [];
  for (let i = 1; i <= n; i++) queue.push(i);
  while (queue.length > 1) {
    for (let i = 1; i < k; i++) queue.push(queue.shift());
    queue.shift();
  }
  return queue[0];
}
`,
    hints: [
      { en: "A queue is a circle: dequeue someone and enqueue them again to move past them.", fr: "Une file est un cercle : défilez quelqu'un et réenfilez-le pour passer au suivant." },
      { en: "Move k − 1 people to the back, then dequeue the k-th for good.", fr: "Faites passer k − 1 personnes à l'arrière, puis défilez définitivement la k-ième." },
    ],
    tests: [
      { args: [7, 3], expected: 4 },
      { args: [5, 2], expected: 3 },
      { args: [10, 2], expected: 5 },
      { args: [6, 1], expected: 6 },
      { args: [1, 5], expected: 1 },
    ],
  },
];
