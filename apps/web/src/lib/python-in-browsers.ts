/**
 * What a browser downloads before the first line of Python runs, with each tool, in bytes after `gzip -9`. Measured on
 * 1 January 2027 from the files in each tool's package, on npm or PyPI:
 *
 * - Transcrypt 3.9.5: a counter compiled with `transcrypt -b -m`, which minifies: counter.js and org.transcrypt.__runtime__.js
 * - Brython 3.15.1: brython.min.js. Python's library is another file, brython_stdlib.js (1.1 MB), loaded when a page needs it
 * - PyScript 0.7.31 with MicroPython 1.29.0-6: core.js, the file it imports, micropython.mjs and micropython.wasm
 * - Pyodide 314.0.8: pyodide.mjs, pyodide.asm.mjs, pyodide.asm.wasm, python_stdlib.zip and pyodide-lock.json
 *
 * spidder's own is measured by `pnpm demos`. Measure all of them again together, or not at all.
 */
const firstDownload = { transcrypt: 11_134, brython: 243_340, micropython: 276_501, pyodide: 6_325_325 };

/** "243 KB", "6.3 MB". */
export function inWords(bytes: number): string {
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${(bytes / 1000).toFixed(bytes < 10_000 ? 1 : 0)} KB`;
}

export const transcryptSize = inWords(firstDownload.transcrypt);
export const brythonSize = inWords(firstDownload.brython);
export const micropythonSize = inWords(firstDownload.micropython);
export const pyodideSize = inWords(firstDownload.pyodide);
