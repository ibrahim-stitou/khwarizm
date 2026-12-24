/** Runs JavaScript the way a console would: `console.log` prints values readably. */

const isPlain = (v: object) => {
  const proto = Object.getPrototypeOf(v) as object | null;
  return proto === null || proto === Object.prototype;
};

/** A value as Node's console would show it, on one line. */
export function inspect(v: unknown, depth = 0, seen: readonly object[] = []): string {
  if (typeof v === "string") return depth === 0 ? v : JSON.stringify(v);
  if (typeof v === "bigint") return `${v}n`;
  if (typeof v === "symbol") return v.toString();
  if (typeof v === "function") return v.name ? `[Function: ${v.name}]` : "[Function]";
  if (typeof v !== "object" || v === null) return Object.is(v, -0) ? "-0" : String(v);
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (v instanceof Date) return v.toISOString();
  if (v instanceof RegExp) return String(v);
  if (seen.includes(v)) return "[Circular]";
  const path = [...seen, v];
  const sub = (x: unknown) => inspect(x, depth + 1, path);
  const wrap = (open: string, items: string[], close: string) => (items.length ? `${open} ${items.join(", ")} ${close}` : open + close);
  // Eight levels is a long linked list; deeper is noise.
  if (depth > 8) return "…";
  if (Array.isArray(v)) return Array.from(v, sub).length ? `[${Array.from(v, sub).join(", ")}]` : "[]";
  if (v instanceof Map) return wrap(`Map(${v.size}) {`, Array.from(v, ([k, x]) => `${sub(k)} => ${sub(x)}`), "}");
  if (v instanceof Set) return wrap(`Set(${v.size}) {`, Array.from(v, sub), "}");
  if (ArrayBuffer.isView(v) && !(v instanceof DataView)) {
    const items = Array.from(v as unknown as ArrayLike<unknown>, sub);
    return `${v.constructor.name}(${items.length}) [${items.join(", ")}]`;
  }
  const name = isPlain(v) ? "" : `${v.constructor?.name || "Object"} `;
  const key = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));
  return wrap(`${name}{`, Object.entries(v).map(([k, x]) => `${key(k)}: ${sub(x)}`), "}");
}

type Write = (stream: "out" | "err", text: string) => void;

/** `console.log("%d items", 3)` is rare in teaching code: arguments are simply joined with spaces. */
function makeConsole(write: Write) {
  let indent = "";
  const print = (stream: "out" | "err") => (...args: unknown[]) => write(stream, `${(indent + args.map((a) => inspect(a)).join(" ")).replaceAll("\n", `\n${indent}`)}\n`);
  const log = print("out");
  const err = print("err");
  const counts = new Map<string, number>();
  return {
    log,
    info: log,
    debug: log,
    dir: (v: unknown) => log(v),
    error: err,
    warn: err,
    table: (rows: unknown) => {
      if (rows && typeof rows === "object") for (const [k, v] of Object.entries(rows)) log(`${k}:`, v);
      else log(rows);
    },
    assert: (ok: unknown, ...args: unknown[]) => {
      if (!ok) err("Assertion failed", ...args);
    },
    count: (label = "default") => {
      counts.set(label, (counts.get(label) ?? 0) + 1);
      log(`${label}: ${counts.get(label)}`);
    },
    group: (...args: unknown[]) => {
      if (args.length) log(...args);
      indent += "  ";
    },
    groupEnd: () => void (indent = indent.slice(2)),
    time: () => {},
    timeEnd: () => {},
  };
}

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (...args: string[]) => (...args: unknown[]) => Promise<unknown>;
/** Lines the Function constructor puts before the body. */
const WRAPPER_LINES = 2;

/** "TypeError: x is not a function (line 3)": the engine's own stack points inside our wrapper. */
export function describeError(e: unknown): string {
  if (!(e instanceof Error)) return `Uncaught ${inspect(e, 1)}`;
  const at = /(?:<anonymous>|Function|anonymous):(\d+):\d+/.exec(e.stack ?? "");
  const line = at ? Number(at[1]) - WRAPPER_LINES : 0;
  return `${e.name}: ${e.message}${line > 0 ? ` (line ${line})` : ""}`;
}

/**
 * Runs `code` to the end, timers included. `prompt()` reads the next line of `stdin`.
 * Rejects with whatever the program threw, even from a timer.
 */
export function runJavaScript(code: string, stdin: string, write: Write): Promise<void> {
  const input = stdin ? stdin.replace(/\n$/, "").split("\n") : [];
  return new Promise((resolve, reject) => {
    let waiting = 1;
    const release = () => {
      if (--waiting === 0) resolve();
    };
    const live = new Set<number>();
    const guarded = (fn: (...a: unknown[]) => void, args: unknown[]) => {
      try {
        fn(...args);
      } catch (e) {
        reject(e);
      }
    };
    const later = (fn: (...a: unknown[]) => void, ms = 0, ...args: unknown[]) => {
      waiting++;
      const id = Number(
        setTimeout(() => {
          live.delete(id);
          guarded(fn, args);
          release();
        }, ms),
      );
      live.add(id);
      return id;
    };
    const every = (fn: (...a: unknown[]) => void, ms = 0, ...args: unknown[]) => {
      waiting++;
      const id = Number(setInterval(() => guarded(fn, args), ms));
      live.add(id);
      return id;
    };
    const clear = (id: number) => {
      clearTimeout(id);
      clearInterval(id);
      if (live.delete(id)) release();
    };
    const scope = {
      console: makeConsole(write),
      prompt: () => input.shift() ?? null,
      setTimeout: later,
      setInterval: every,
      clearTimeout: clear,
      clearInterval: clear,
    };
    let program: (...args: unknown[]) => Promise<unknown>;
    try {
      program = new AsyncFunction(...Object.keys(scope), `"use strict";${code}`);
    } catch (e) {
      reject(e);
      return;
    }
    program(...Object.values(scope)).then(release, reject);
  });
}
