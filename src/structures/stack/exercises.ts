import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "stack-brackets",
    title: { en: "Balanced brackets", fr: "Parenthèses équilibrées" },
    prompt: {
      en: "Return `true` if every bracket in `s` — `()`, `[]`, `{}` — is closed in the right order. Other characters are ignored. `\"f(a[0])\"` → `true`, `\"([)]\"` → `false`.",
      fr: "Renvoyez `true` si chaque parenthèse de `s` — `()`, `[]`, `{}` — est fermée dans le bon ordre. Les autres caractères sont ignorés. `\"f(a[0])\"` → `true`, `\"([)]\"` → `false`.",
    },
    entry: "isBalanced",
    params: [{ name: "s" }],
    starter: `function isBalanced(s) {
  // …
}
`,
    solution: `function isBalanced(s) {
  const opener = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const ch of s) {
    if ("([{".includes(ch)) stack.push(ch);
    else if (ch in opener && stack.pop() !== opener[ch]) return false;
  }
  return stack.length === 0;
}
`,
    hints: [
      { en: "Push every opening bracket. A closing bracket must match the top of the stack.", fr: "Empilez chaque ouvrante. Une fermante doit correspondre au sommet de la pile." },
      { en: "At the end, the stack must be empty: \"((\" is not balanced.", fr: "À la fin, la pile doit être vide : « (( » n'est pas équilibré." },
    ],
    tests: [
      { args: ["([]{})"], expected: true },
      { args: ["([)]"], expected: false },
      { args: ["f(a[0])"], expected: true },
      { args: ["(("], expected: false },
      { args: ["}{"], expected: false },
      { args: [""], expected: true },
    ],
  },
  {
    id: "stack-rpn",
    title: { en: "Calculator (postfix)", fr: "Calculatrice (postfixe)" },
    prompt: {
      en: "Evaluate an expression in postfix notation: numbers come first, then the operator (`+`, `-`, `*`). `[\"2\", \"3\", \"+\", \"4\", \"*\"]` means (2 + 3) × 4 → `20`.",
      fr: "Évaluez une expression en notation postfixe : les nombres d'abord, puis l'opérateur (`+`, `-`, `*`). `[\"2\", \"3\", \"+\", \"4\", \"*\"]` veut dire (2 + 3) × 4 → `20`.",
    },
    entry: "evalRPN",
    params: [{ name: "tokens" }],
    starter: `function evalRPN(tokens) {
  // …
}
`,
    solution: `function evalRPN(tokens) {
  const stack = [];
  for (const t of tokens) {
    if (t === "+" || t === "-" || t === "*") {
      const b = stack.pop();
      const a = stack.pop();
      stack.push(t === "+" ? a + b : t === "-" ? a - b : a * b);
    } else {
      stack.push(Number(t));
    }
  }
  return stack.pop();
}
`,
    hints: [
      { en: "A number goes on the stack. An operator pops two numbers and pushes the result.", fr: "Un nombre va sur la pile. Un opérateur dépile deux nombres et empile le résultat." },
      { en: "Order matters for `-`: the first pop is the right operand.", fr: "L'ordre compte pour `-` : le premier dépilé est l'opérande de droite." },
    ],
    tests: [
      { args: [["2", "3", "+", "4", "*"]], expected: 20 },
      { args: [["4", "10", "-"]], expected: -6 },
      { args: [["5", "1", "2", "+", "4", "*", "+", "3", "-"]], expected: 14 },
      { args: [["7"]], expected: 7 },
    ],
  },
];
