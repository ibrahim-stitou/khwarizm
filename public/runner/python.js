import { createEmitter, OutputLimit, ownTraceback } from "./shared.js";

/** CPython compiled to WebAssembly (MPL-2.0). Pinned: the service worker keeps it for offline use. */
const PYODIDE = "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/";
const post = (m) => self.postMessage(m);

async function load() {
  const { loadPyodide } = await import(`${PYODIDE}pyodide.mjs`);
  const py = await loadPyodide({ indexURL: PYODIDE });
  // Send text as soon as it is printed: a killed program keeps what it had shown.
  py.runPython("import sys; sys.stdout.reconfigure(write_through=True); sys.stderr.reconfigure(write_through=True)");
  return py;
}

let ready = null;

/** @param {{ data: import("../../src/lib/runner/types").Program }} e */
self.onmessage = async ({ data }) => {
  let py;
  try {
    if (!ready) post({ type: "stage", stage: "load" });
    py = await (ready ??= load());
  } catch {
    ready = null;
    post({ type: "done", status: "offline" });
    return;
  }

  const out = createEmitter(post);
  const writer = (stream) => {
    const decoder = new TextDecoder();
    return {
      write: (bytes) => {
        out.write(stream, decoder.decode(bytes, { stream: true }));
        return bytes.length;
      },
    };
  };
  const input = data.stdin ? data.stdin.replace(/\n$/, "").split("\n") : [];
  py.setStdin({ stdin: () => input.shift() ?? null });
  py.setStdout(writer("out"));
  py.setStderr(writer("err"));

  post({ type: "stage", stage: "run" });
  // A new namespace per run: nothing left over from the previous program.
  const globals = py.globals.get("dict")();
  globals.set("__name__", "__main__");
  let status = "ok";
  try {
    if (data.prelude) py.runPython(data.prelude, { globals, filename: "chapter.py" });
    py.runPython(data.code, { globals, filename: "main.py" });
    py.runPython("import sys; sys.stdout.flush(); sys.stderr.flush()");
  } catch (e) {
    if (out.full) {
      // Python still holds unsent text: this copy cannot be reused.
      post({ type: "out", stream: "err", text: `\n${new OutputLimit().message}\n` });
      post({ type: "done", status: "error", spent: true });
      return;
    }
    const text = ownTraceback(e instanceof Error ? e.message : String(e));
    if (!/^SystemExit(: (0|None))?$/m.test(text)) {
      status = "error";
      out.flush();
      post({ type: "out", stream: "err", text });
    }
  }
  out.flush();
  globals.destroy();
  post({ type: "done", status });
};
