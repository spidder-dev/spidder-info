/** How a result is written. Apart from `benchmarks.ts`, so that a component in the browser doesn't load every result. */

export type Unit = "ms" | "bytes" | "mb" | "count";

const fixed = (n: number, digits: number) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** 984 ms, 3.4 s, 11.5 KB, 1.1 MB. A kilobyte is 1,000 bytes, as everywhere on this site. */
export function show(value: number | null | undefined, unit: Unit): string {
  if (value == null) return "–";
  if (unit === "count") return fixed(value, 0);
  if (unit === "mb") return `${fixed(value, value > 0 && value < 1 ? 2 : 0)} MB`;
  if (unit === "bytes") return value < 1e6 ? `${fixed(value / 1000, value < 1e5 ? 1 : 0)} KB` : `${fixed(value / 1e6, 1)} MB`;
  return value < 1000 ? `${fixed(value, value < 10 ? 1 : 0)} ms` : `${fixed(value / 1000, 1)} s`;
}

/** Seconds as the home page's graphs write them: 8.1, 0.6, 0.45. */
export const seconds = (s: number) => fixed(s, s < 0.5 ? 2 : 1);
