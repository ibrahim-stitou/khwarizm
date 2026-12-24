import { transform } from "sucrase";
import { describe, expect, it } from "vitest";
import { highlight } from "../highlight";
import { createEmitter, MAX_OUTPUT, OutputLimit, ownTraceback } from "../../../public/runner/shared.js";
import { describeError, inspect, runJavaScript } from "./javascript";
import { SAMPLES } from "./samples";
import { RUN_LANGS, type WorkerMessage } from "./types";

async function run(code: string, stdin = "") {
  let text = "";
  await runJavaScript(code, stdin, (_, t) => (text += t));
  return text;
}

describe("runJavaScript", () => {
  it("prints values readably", () => {
    expect(inspect([1, "a", { k: null }])).toBe('[1, "a", { k: null }]');
    expect(inspect(new Map([["a", 1]]))).toBe('Map(1) { "a" => 1 }');
    expect(inspect(new Set())).toBe("Set(0) {}");
    class Node {
      value = 1;
      next: Node | null = null;
    }
    const n = new Node();
    n.next = n;
    expect(inspect(n)).toBe("Node { value: 1, next: [Circular] }");
  });

  it("waits for timers and awaits, and reads input line by line", async () => {
    expect(await run('setTimeout(() => console.log("later"), 5); console.log("now"); await null; console.log(prompt(), prompt(), prompt())', "a\nb\n")).toBe("now\na b null\nlater\n");
    expect(await run("let n = 0; const id = setInterval(() => { console.log(++n); if (n === 2) clearInterval(id); }, 1)")).toBe("1\n2\n");
  });

  it("reports errors with the learner's line number, timers included", async () => {
    const error = await run("const a = 1;\n\nnull.x;").catch((e: unknown) => describeError(e));
    expect(error).toMatch(/^TypeError: .*\(line 3\)$/);
    await expect(run("setTimeout(() => { throw new Error('late') }, 1)")).rejects.toThrow("late");
    await expect(run("const = 3")).rejects.toThrow(SyntaxError);
  });
});

describe("createEmitter", () => {
  it("sends early chunks at once, groups a flood and stops it at the limit", () => {
    const sent: WorkerMessage[] = [];
    const out = createEmitter((m) => sent.push(m), () => 0);
    out.write("out", "a");
    expect(sent).toHaveLength(1);
    expect(() => {
      for (;;) out.write("out", "0123456789");
    }).toThrow(OutputLimit);
    expect(sent.length).toBeLessThan(250);
    const text = sent.map((m) => (m.type === "out" ? m.text : "")).join("");
    expect(text).toHaveLength(MAX_OUTPUT);
  });
});

describe("ownTraceback", () => {
  it("drops the interpreter's own frames", () => {
    const raw = `Traceback (most recent call last):
  File "/lib/python314.zip/_pyodide/_base.py", line 523, in eval_code
    .run(globals, locals)
     ~~~^^^^^^^^^^^^^^^^^
  File "main.py", line 2, in <module>
    f()
  File "main.py", line 1, in f
ZeroDivisionError: division by zero
`;
    expect(ownTraceback(raw)).toBe(`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    f()
  File "main.py", line 1, in f
ZeroDivisionError: division by zero
`);
  });
});

describe("samples", () => {
  it.each(SAMPLES.map((s) => [s.id, s] as const))("%s prints the same thing in JavaScript and TypeScript", async (_, s) => {
    expect(await run(s.code.javascript, s.stdin)).toBe(s.out);
    expect(await run(transform(s.code.typescript, { transforms: ["typescript"], disableESTransforms: true }).code, s.stdin)).toBe(s.out);
  });

  it("are highlighted without changing a character", () => {
    for (const s of SAMPLES) for (const lang of RUN_LANGS) expect(highlight(s.code[lang], lang).map((t) => t.text).join("")).toBe(s.code[lang]);
  });
});

describe("highlight", () => {
  it("knows strings, comments, keywords and calls", () => {
    const kinds = highlight('def f(x):  # "no"\n    return "#1" + g(2)', "python").filter((t) => t.kind !== "plain").map((t) => `${t.kind}:${t.text}`);
    expect(kinds).toEqual(["keyword:def", "call:f", 'comment:# "no"', "keyword:return", 'string:"#1"', "call:g", "number:2"]);
    expect(highlight("#include <map>", "cpp")[0]).toEqual({ kind: "keyword", text: "#include" });
  });
});
