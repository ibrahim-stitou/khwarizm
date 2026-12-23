import type { Exercise, ValueShape } from "@/engine/types";

/**
 * The exercise judge: pure, so it runs the same in a Web Worker (the app) and in
 * Node (the tests). It turns test arrays into real nodes, calls the learner's
 * function, reads the result back and compares it.
 */

export interface TestRun {
  readonly pass: boolean;
  /** `entry(args…)` as text. */
  readonly call: string;
  readonly expected: string;
  /** What came back (or the thrown error's message). */
  readonly got: string;
  readonly error?: string;
  readonly logs: readonly string[];
}

export type JudgeResult =
  | { readonly kind: "ran"; readonly tests: readonly TestRun[] }
  | { readonly kind: "forbidden"; readonly index: number }
  | { readonly kind: "syntax"; readonly message: string }
  | { readonly kind: "missing"; readonly entry: string }
  | { readonly kind: "timeout" };

// ---------------------------------------------------------------------------
// Shapes: plain arrays ⇄ nodes
// ---------------------------------------------------------------------------

interface ListNode {
  value: unknown;
  next: ListNode | null;
}
interface TreeNode {
  value: unknown;
  left: TreeNode | null;
  right: TreeNode | null;
}
interface TrieNode {
  children: Record<string, TrieNode>;
  end: boolean;
}

const MAX_NODES = 10_000;

export function toList(values: readonly unknown[]): ListNode | null {
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) head = { value: values[i], next: head };
  return head;
}

export function fromList(head: unknown): unknown[] {
  const out: unknown[] = [];
  let cur = head as ListNode | null | undefined;
  while (cur) {
    if (out.length >= MAX_NODES) throw new Error("The list never ends: is there a cycle?");
    out.push(cur.value);
    cur = cur.next;
  }
  return out;
}

/** Level order with nulls for missing children, like LeetCode. */
export function toTree(values: readonly unknown[]): TreeNode | null {
  if (values.length === 0 || values[0] === null) return null;
  const root: TreeNode = { value: values[0], left: null, right: null };
  const queue: TreeNode[] = [root];
  let i = 1;
  while (queue.length && i < values.length) {
    const node = queue.shift()!;
    for (const side of ["left", "right"] as const) {
      if (i >= values.length) break;
      const v = values[i++];
      if (v !== null && v !== undefined) {
        node[side] = { value: v, left: null, right: null };
        queue.push(node[side]!);
      }
    }
  }
  return root;
}

export function fromTree(root: unknown): unknown[] {
  const out: unknown[] = [];
  const queue: (TreeNode | null)[] = [(root as TreeNode | null | undefined) ?? null];
  let seen = 0;
  while (queue.length) {
    const node = queue.shift()!;
    if (!node) {
      out.push(null);
      continue;
    }
    if (++seen > MAX_NODES) throw new Error("The tree never ends: is a node its own descendant?");
    out.push(node.value);
    queue.push(node.left ?? null, node.right ?? null);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

export function toTrie(words: readonly unknown[]): TrieNode {
  const root: TrieNode = { children: {}, end: false };
  for (const w of words) {
    let node = root;
    for (const ch of String(w)) node = node.children[ch] ??= { children: {}, end: false };
    node.end = true;
  }
  return root;
}

export function fromTrie(root: unknown): string[] {
  const out: string[] = [];
  let seen = 0;
  const walk = (node: TrieNode | null | undefined, prefix: string) => {
    if (!node || typeof node !== "object") return;
    if (++seen > MAX_NODES) throw new Error("The trie never ends.");
    if (node.end) out.push(prefix);
    for (const ch of Object.keys(node.children ?? {}).sort()) walk(node.children[ch], prefix + ch);
  };
  walk(root as TrieNode, "");
  return out;
}

const into = (v: unknown, shape?: ValueShape): unknown =>
  shape === "list" ? toList(v as unknown[]) : shape === "tree" ? toTree(v as unknown[]) : shape === "trie" ? toTrie(v as unknown[]) : v;

const outOf = (v: unknown, shape?: ValueShape): unknown =>
  shape === "list" ? fromList(v) : shape === "tree" ? fromTree(v) : shape === "trie" ? fromTrie(v) : v;

// ---------------------------------------------------------------------------
// Showing and comparing values
// ---------------------------------------------------------------------------

/** A short, stable text for any value: also what we compare. */
export function show(v: unknown, depth = 0): string {
  if (v === undefined) return "undefined";
  if (v === null) return "null";
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "number") return Object.is(v, -0) ? "0" : String(v);
  if (typeof v === "boolean" || typeof v === "bigint") return String(v);
  if (typeof v === "function") return "function";
  if (depth > 6) return "…";
  if (Array.isArray(v)) return `[${v.map((x) => show(x, depth + 1)).join(", ")}]`;
  if (v instanceof Map) return `Map(${v.size})`;
  if (v instanceof Set) return `Set(${v.size})`;
  const entries = Object.keys(v as object)
    .sort()
    .map((k) => `${k}: ${show((v as Record<string, unknown>)[k], depth + 1)}`);
  return `{ ${entries.join(", ")} }`;
}

const clone = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

/** Strips comments and strings so a forbidden word in a comment does not count. */
export const codeOnly = (src: string): string =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, '""');

// ---------------------------------------------------------------------------
// Running
// ---------------------------------------------------------------------------

/**
 * Runs every test of `exercise` against `source`. Never throws: a thrown error
 * is a failed test, a parse error is a "syntax" result. Infinite loops are the
 * caller's job (the worker is terminated after a timeout).
 */
export function judge(exercise: Exercise, source: string): JudgeResult {
  const stripped = codeOnly(source);
  const banned = (exercise.forbid ?? []).findIndex((f) => new RegExp(f.pattern).test(stripped));
  if (banned >= 0) return { kind: "forbidden", index: banned };

  const logs: string[] = [];
  const fakeConsole = {
    log: (...a: unknown[]) => {
      if (logs.length < 50) logs.push(a.map((x) => (typeof x === "string" ? x : show(x))).join(" "));
    },
  };

  let fn: unknown;
  try {
    // The learner's own code, in their own browser (inside a worker): this is the point.
    fn = new Function("console", `"use strict";\n${source}\n;return typeof ${exercise.entry} === "function" ? ${exercise.entry} : undefined;`)(fakeConsole);
  } catch (e) {
    return { kind: "syntax", message: e instanceof Error ? e.message : String(e) };
  }
  if (typeof fn !== "function") return { kind: "missing", entry: exercise.entry };

  const from = exercise.result?.from ?? "return";
  const tests = exercise.tests.map((test): TestRun => {
    logs.length = 0;
    const call = `${exercise.entry}(${test.args.map((a) => show(a)).join(", ")})`;
    const expected = show(test.expected);
    const args = test.args.map((a, i) => into(clone(a), exercise.params[i]?.shape));
    try {
      const returned = (fn as (...a: unknown[]) => unknown)(...args);
      const raw = from === "return" ? returned : args[from];
      const shape = exercise.result?.shape ?? (from === "return" ? undefined : exercise.params[from]?.shape);
      const got = show(outOf(raw, shape));
      return { pass: got === expected, call, expected, got, logs: [...logs] };
    } catch (e) {
      const message = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      return { pass: false, call, expected, got: "—", error: message, logs: [...logs] };
    }
  });
  return { kind: "ran", tests };
}
