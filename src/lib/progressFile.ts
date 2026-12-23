/** Progress export/import: a small, versioned JSON file the learner keeps or moves between devices. */
import { RESULT, type DailyResult } from "./daily";
import type { ReviewCard } from "./review";

export interface ProgressData {
  completed: Record<string, string>;
  practice: Record<string, number>;
  predictions: { right: number; total: number };
  /** slug → spaced-review card. Files from before reviews existed simply have none. */
  review: Record<string, ReviewCard>;
  /** Local day (YYYY-MM-DD) → daily challenge result ("101"). Older files have none. */
  daily: Record<string, DailyResult>;
}

/** Kept from the project's first name so older progress files still import. */
export const PROGRESS_FILE_KIND = "structuraflow/progress";

export function serializeProgress(data: ProgressData, now = new Date()): string {
  return JSON.stringify({ kind: PROGRESS_FILE_KIND, version: 1, exportedAt: now.toISOString(), ...data }, null, 2);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e9;
const ID = /^[a-z0-9-]{1,40}(:[a-z0-9-]{1,60})?$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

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
  const review: Record<string, ReviewCard> = {};
  if (isRecord(raw.review))
    for (const [slug, c] of Object.entries(raw.review))
      if (ID.test(slug) && isRecord(c) && isCount(c.box) && c.box >= 1 && c.box <= 5 && typeof c.due === "string" && DAY.test(c.due) && isCount(c.passes))
        review[slug] = { box: c.box, due: c.due, passes: c.passes };
  const daily: Record<string, DailyResult> = {};
  if (isRecord(raw.daily)) for (const [day, r] of Object.entries(raw.daily)) if (DAY.test(day) && typeof r === "string" && RESULT.test(r)) daily[day] = r;
  return { completed, practice, predictions: { right, total }, review, daily };
}

/** The card that has been worked on the most wins: more passed reviews, then a higher box. */
const stronger = (a: ReviewCard, b: ReviewCard) => (b.passes !== a.passes ? b.passes > a.passes : b.box > a.box) ? b : a;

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
  const review = { ...a.review };
  for (const [slug, card] of Object.entries(b.review)) {
    const mine = review[slug];
    review[slug] = mine ? stronger(mine, card) : card;
  }
  // A day played on both devices: the copy that got further wins.
  const daily = { ...a.daily };
  for (const [day, r] of Object.entries(b.daily)) if (r.length > (daily[day]?.length ?? 0)) daily[day] = r;
  return { completed, practice, predictions, review, daily };
}
