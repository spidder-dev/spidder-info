import { readFile } from "node:fs/promises";
import { cacheLife } from "next/cache";
import path from "node:path";

const root = process.cwd();

/**
 * Read a file the demo script produced: the Python source in spidder/,
 * its compiled output in public/live/, or a captured compiler error.
 * The page shows exactly what runs.
 */
export async function readDemo(relative: string): Promise<string> {
  "use cache";
  cacheLife("max");
  // Read at build time only; keep the tracer from bundling the whole project.
  const text = await readFile(path.join(/*turbopackIgnore: true*/ root, relative), "utf8");
  // A compiled module ends by naming its source map, which DevTools reads
  // from the file served. Shown on a page, that line is noise.
  return relative.endsWith(".js") ? text.replace(/\/\/# sourceMappingURL=\S+\n?$/, "") : text;
}

export type LearnDemo = { name: string; file: string; python: string; compiled: string; explain: string };

/** A tutorial demo from spidder/learn/: its Python source, its compiled module and its `spidder explain` report. */
export async function readLearnDemo(name: string): Promise<LearnDemo> {
  const [python, compiled, explain] = await Promise.all([
    readDemo(`spidder/learn/${name}.py`),
    readDemo(`public/live/learn/${name}.js`),
    readDemo(`public/live/learn/explain/${name}.txt`),
  ]);
  return { name, file: `${name}.py`, python, compiled, explain: explain.trimEnd() };
}

/** A captured compiler error from spidder/errors/, by file name without `.py`. */
export async function readError(id: string): Promise<string> {
  return (await readDemo(`public/live/errors/${id}.txt`)).trimEnd();
}

/** What a counter's whole release build weighs, gzipped, as the demo script measured it: "2.7 KB". */
export async function readCounterSize(): Promise<string> {
  const sizes = JSON.parse(await readDemo("public/live/learn/release/sizes.json")) as { counter: { release: number } };
  return `${(sizes.counter.release / 1000).toFixed(1)} KB`;
}
