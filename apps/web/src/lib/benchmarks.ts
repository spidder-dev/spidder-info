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
  footprint: { install_mb: number; packages: number; app_lines: number; table_app_lines: number; project_mb?: number };
  crowd: { p50_ms: number; p95_ms: number; server_cpu_pct_of_one_core: number };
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

/** spidder's two apps, and Pyodide, which is not a framework: Python itself in the browser, to compare with. */
export const isSpidder = (f: Framework) => f.id.startsWith("spidder");
export const others = frameworks.filter((f) => !isSpidder(f) && f.id !== "pyodide");

export type Unit = "ms" | "bytes";

/** 984 ms, 3.4 s, 11.5 KB, 1.1 MB. A kilobyte is 1,000 bytes, as everywhere on this site. */
export function show(value: number | null | undefined, unit: Unit): string {
  if (value == null) return "–";
  const fixed = (n: number, digits: number) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (unit === "bytes") return value < 1e6 ? `${fixed(value / 1000, value < 1e5 ? 1 : 0)} KB` : `${fixed(value / 1e6, 1)} MB`;
  return value < 1000 ? `${fixed(value, 0)} ms` : `${fixed(value / 1000, 1)} s`;
}

/** The questions the chart answers, one at a time. Less is better in every one of them. */
export const measures: { id: string; label: string; unit: Unit; about: string; of: (f: Framework) => Stat }[] = [
  {
    id: "phone",
    label: "Ready on a phone",
    unit: "ms",
    about: "From opening the page to the first search that works, on a mid-range phone with slow 4G.",
    of: (f) => f.main.phone.usable,
  },
  {
    id: "desktop",
    label: "Ready on a computer",
    unit: "ms",
    about: "The same, on a computer beside the server: no network delay, so this is the framework's own time.",
    of: (f) => f.main.desktop.usable,
  },
  {
    id: "size",
    label: "Download",
    unit: "bytes",
    about: "Everything the page fetched before its first working search, compressed.",
    of: (f) => f.main.bytes,
  },
  {
    id: "search",
    label: "Search, far away",
    unit: "ms",
    about: "From the last key to the new results, 300 ms from the server: a visitor in India, a server in the US.",
    of: (f) => f.far.far.search,
  },
  {
    id: "big",
    label: "5,000 people",
    unit: "ms",
    about: "The same page with 5,000 people in place of 200, ready on the phone.",
    of: (f) => f.big.phone.usable,
  },
  {
    id: "table",
    label: "A table of 1,000 rows",
    unit: "ms",
    about: "Each framework's own table component with 1,000 rows, ready on the phone.",
    of: (f) => f.table.phone.usable,
  },
  {
    id: "crowd",
    label: "30 people at once",
    unit: "ms",
    about: "30 open pages searching at the same moment: how long one search takes. Browsers and server share one machine.",
    of: (f) => ({ mid: f.crowd.p50_ms }),
  },
];
