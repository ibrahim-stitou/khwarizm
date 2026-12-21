/** Progress export/import: a small, versioned JSON file the learner keeps or moves between devices. */

export interface ProgressData {
  completed: Record<string, string>;
  practice: Record<string, number>;
  predictions: { right: number; total: number };
}

/** Kept from the project's first name so older progress files still import. */
export const PROGRESS_FILE_KIND = "structuraflow/progress";

export function serializeProgress(data: ProgressData, now = new Date()): string {
  return JSON.stringify({ kind: PROGRESS_FILE_KIND, version: 1, exportedAt: now.toISOString(), ...data }, null, 2);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e9;
const ID = /^[a-z0-9-]{1,40}(:[a-z0-9-]{1,60})?$/i;

/** Parse and validate an untrusted file. Unknown or malformed entries are dropped, never trusted. */
export function parseProgress(text: string): ProgressData | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(raw) || raw.kind !== PROGRESS_FILE_KIND) return null;
  const completed: Record<string, string> = {};
  if (isRecord(raw.completed))
    for (const [id, date] of Object.entries(raw.completed))
      if (ID.test(id) && typeof date === "string" && !Number.isNaN(Date.parse(date))) completed[id] = new Date(date).toISOString();
  const practice: Record<string, number> = {};
  if (isRecord(raw.practice)) for (const [slug, n] of Object.entries(raw.practice)) if (ID.test(slug) && isCount(n)) practice[slug] = n;
  const p = isRecord(raw.predictions) ? raw.predictions : {};
  const total = isCount(p.total) ? p.total : 0;
  const right = isCount(p.right) ? Math.min(p.right, total) : 0;
  return { completed, practice, predictions: { right, total } };
}

/** Merging never loses work: union of missions (earliest date wins), the higher counters win. */
export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const completed = { ...a.completed };
  for (const [id, date] of Object.entries(b.completed)) {
    const mine = completed[id];
    if (!mine || date < mine) completed[id] = date;
  }
  const practice = { ...a.practice };
  for (const [slug, n] of Object.entries(b.practice)) practice[slug] = Math.max(practice[slug] ?? 0, n);
  const predictions = b.predictions.total > a.predictions.total ? b.predictions : a.predictions;
  return { completed, practice, predictions };
}
