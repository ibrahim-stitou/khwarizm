/*
 * Shared by the code runners. These files are plain modules, served as they are:
 * Python refuses to load in the classic workers our bundler produces.
 */

/** Past this, a program is printing in a loop: showing more would only freeze the page. */
export const MAX_OUTPUT = 100_000;
const EAGER_CHUNKS = 200;
const FLUSH_MS = 50;

export class OutputLimit extends Error {
  constructor() {
    super(`Output stopped after ${MAX_OUTPUT.toLocaleString("en")} characters.`);
    this.name = "OutputLimit";
  }
}

/**
 * Sends a program's output to the page. The first chunks go out at once (so they survive
 * if the program is killed); after that they are grouped, or a print in a loop would flood the page.
 * @param {(message: { type: "out", stream: "out" | "err", text: string }) => void} post
 * @param {() => number} now
 */
export function createEmitter(post, now = () => performance.now()) {
  /** @type {{ stream: "out" | "err", text: string } | null} */
  let pending = null;
  let chunks = 0;
  let total = 0;
  let last = 0;

  const flush = () => {
    if (pending) post({ type: "out", ...pending });
    pending = null;
    last = now();
  };
  /** @type {(stream: "out" | "err", text: string) => void} */
  const write = (stream, text) => {
    if (!text) return;
    const room = MAX_OUTPUT - total;
    total += text.length;
    if (pending && pending.stream !== stream) flush();
    pending = { stream, text: (pending?.text ?? "") + text.slice(0, Math.max(0, room)) };
    if (++chunks <= EAGER_CHUNKS || total > MAX_OUTPUT || now() - last > FLUSH_MS) flush();
    if (total > MAX_OUTPUT) throw new OutputLimit();
  };
  return {
    write,
    flush,
    /** The program was cut off for printing too much. */
    get full() {
      return total > MAX_OUTPUT;
    },
  };
}

/**
 * Keeps the part of a Python traceback about the learner's own code.
 * @param {string} message
 */
export function ownTraceback(message) {
  const out = [];
  let keep = true;
  for (const line of message.trimEnd().split("\n")) {
    const frame = /^ {2}File "([^"]*)"/.exec(line);
    if (frame) keep = frame[1] === "main.py";
    else if (!line.startsWith("  ")) keep = true;
    if (keep) out.push(line);
  }
  return `${out.join("\n")}\n`;
}
