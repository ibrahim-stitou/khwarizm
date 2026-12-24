import { createEmitter } from "./shared.js";

/**
 * The real clang and lld, compiled to WebAssembly (browsercc, MIT), and a small WASI
 * runtime (browser_wasi_shim, MIT). Pinned: the service worker keeps them for offline use.
 *
 * Each compilation leaves hundreds of megabytes behind, which only closing the worker frees.
 * So a worker runs one program, and the page keeps the downloaded tools (the "kit") for the next.
 */
const CC = "https://cdn.jsdelivr.net/npm/browsercc@0.1.1/dist/";
const WASI_SHIM = "https://cdn.jsdelivr.net/npm/@bjorn3/browser_wasi_shim@0.4.2/dist/index.js";
/** The whole standard library, already parsed: compiling takes 2 s instead of 10. It only works with these flags. */
const HEADERS = "/include/bits/stdc++.h.pch";
const FLAGS = ["-O2", "-std=c++20", "-fno-exceptions", "-include-pch", HEADERS];
const FILE = "main.cpp";
const post = (m) => self.postMessage(m);

const file = async (name) => {
  const response = await fetch(CC + name);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response;
};
const wasm = async (name) => WebAssembly.compileStreaming(await file(name));
const bytes = async (name) => (await file(name)).arrayBuffer();

/** Starts a fresh copy of a tool from its compiled module (each copy can only run once). */
const start = (tool, module, thisProgram, printErr) =>
  tool({
    thisProgram,
    printErr,
    print: printErr,
    instantiateWasm: (imports, done) => {
      WebAssembly.instantiate(module, imports).then((instance) => done(instance, module));
      return {};
    },
  });

const target = (args) => args[args.indexOf("-o") + 1];

/** Downloads the tools. Everything in the kit can be sent to another worker. */
async function loadKit(cc) {
  const [clang, lld, sysroot, headers] = await Promise.all([wasm("clang.wasm"), wasm("lld.wasm"), bytes("sysroot.tar"), bytes("stdc++.h.pch")]);
  // Ask the clang driver, once, for the exact compile and link commands behind our flags.
  let plan = "";
  const driver = await start(cc.Clang, clang, "clang++", (line) => (plan += `${line}\n`));
  driver.FS.writeFile(FILE, "");
  driver.FS.mkdirTree("/lib/wasm32-wasi");
  driver.FS.mkdirTree("/include/c++/v1");
  driver.FS.mkdirTree("/include/bits");
  for (const empty of ["/lib/wasm32-wasi/crt1-command.o", "/lib/wasm32-wasi/crt1-reactor.o", HEADERS]) driver.FS.writeFile(empty, new Uint8Array(0));
  driver.callMain([FILE, ...FLAGS, "-###"]);
  const command = (key) => {
    const line = plan.split("\n").find((l) => l.includes(key));
    if (!line) throw new Error(plan);
    return line.match(/"([^"]*)"/g).map((s) => s.slice(1, -1)).slice(1);
  };
  return { clang, lld, sysroot, headers, compileArgs: command('"-cc1"'), linkArgs: command("wasm-ld") };
}

async function compile(cc, kit, source) {
  let messages = "";
  const say = (line) => (messages += `${line}\n`);
  const clang = await start(cc.Clang, kit.clang, "clang++", say);
  cc.setUpSysroot(clang, kit.sysroot, { [HEADERS]: kit.headers });
  clang.FS.writeFile(FILE, source);
  // callMain changes the array it is given: pass copies.
  if (clang.callMain([...kit.compileArgs]) !== 0) return { messages, module: null };
  const lld = await start(cc.LLD, kit.lld, "wasm-ld", say);
  cc.setUpSysroot(lld, kit.sysroot);
  lld.FS.mkdirTree("/tmp");
  lld.FS.writeFile(target(kit.compileArgs), clang.FS.readFile(target(kit.compileArgs)));
  if (lld.callMain([...kit.linkArgs]) !== 0) return { messages, module: null };
  return { messages, module: await WebAssembly.compile(lld.FS.readFile(target(kit.linkArgs))) };
}

/** @param {{ data: import("../../src/lib/runner/types").Program }} e */
self.onmessage = async ({ data }) => {
  let cc, shim, kit;
  try {
    if (!data.kit) post({ type: "stage", stage: "load" });
    [cc, shim] = await Promise.all([import(`${CC}index.js`), import(WASI_SHIM)]);
    kit = data.kit ?? (await loadKit(cc));
    if (!data.kit) post({ type: "kit", kit });
  } catch {
    post({ type: "done", status: "offline" });
    return;
  }

  const { WASI, File, OpenFile, ConsoleStdout } = shim;
  const out = createEmitter(post);
  let status = "ok";
  try {
    post({ type: "stage", stage: "compile" });
    const { messages, module } = await compile(cc, kit, data.code);
    if (messages.trim()) out.write("err", messages);
    if (!module) status = "error";
    else {
      const writer = (stream) => {
        const decoder = new TextDecoder();
        return new ConsoleStdout((b) => out.write(stream, decoder.decode(b, { stream: true })));
      };
      const wasi = new WASI([], [], [new OpenFile(new File(new TextEncoder().encode(data.stdin ?? ""))), writer("out"), writer("err")]);
      const instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
      post({ type: "stage", stage: "run" });
      const code = wasi.start(instance);
      if (code !== 0) {
        status = "error";
        out.write("err", `Exit code ${code}\n`);
      }
    }
  } catch (e) {
    status = "error";
    out.flush();
    const message = e instanceof Error ? e.message : String(e);
    post({ type: "out", stream: "err", text: `${message === "unreachable" ? "Aborted" : message}\n` });
  }
  out.flush();
  post({ type: "done", status });
};
