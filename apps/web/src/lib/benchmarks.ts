import summary from "./benchmarks.json";

/**
 * The results on /benchmarks. `benchmarks.json` is written by the benchmark itself (its export.py, from every run),
 * and copied here as it is: to change a number, run the benchmark again.
 */

/** Several runs of one measure: the middle one, the quickest and the slowest. */
export type Stat = { mid: number | null; low?: number; high?: number; failed?: number };

type Load = { content: Stat; usable: Stat; search: Stat };

export type Framework = {
  id: string;
  name: string;
  version: string;
  main: { bytes: Stat; desktop: Load; phone: Load; cpu_ms_per_search: number; mb_per_user: number; idle_mb: number };
  big: { bytes: Stat; desktop: Load; phone: Load };
  table: { bytes: Stat; desktop: Load; phone: Load };
  far: { bytes: Stat; far: Load };
  seo: boolean;
  a11y: { rules: number; ids: string[] };
  /** From saving a change to seeing it on the page, in development mode. None where there is no such mode of its own. */
  save: Stat | null;
  footprint: { install_mb: number; packages: number; app_lines: number; table_app_lines: number; project_mb?: number };
};

export const benchmark = summary as {
  date: string;
  browser: string;
  python: string;
  machine: { cpu: string; cpus: number; ram_gb: number; os: string };
  /** The 200-person test, run a second time in the opposite order. */
  second_pass: { phone_ready_moved_pct: number; same_order: boolean };
  frameworks: Framework[];
};

export const frameworks = benchmark.frameworks;

/** One framework's results. A name that isn't in the results stops the build. */
export function result(id: string): Framework {
  const found = frameworks.find((f) => f.id === id);
  if (!found) throw new Error(`benchmarks.json has no "${id}"`);
  return found;
}

/** spidder alone, and spidder with a FastAPI server. */
export const isSpidder = (f: Framework) => f.id.startsWith("spidder");

/** Several names as a sentence has them: a, b and c. */
export const sentence = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`);
