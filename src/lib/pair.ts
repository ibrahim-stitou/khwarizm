/** "3 7", "3,7" or, for two single digits, "37". */
export function pairOf(raw: string, min: number, max: number): [number, number] | null {
  const v = raw.trim();
  const parts = /^\d\d$/.test(v) && max < 10 ? [v[0]!, v[1]!] : v.split(/[\s,;]+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const [a, b] = parts.map(Number) as [number, number];
  const ok = (n: number) => Number.isInteger(n) && n >= min && n <= max;
  return ok(a) && ok(b) ? [a, b] : null;
}
