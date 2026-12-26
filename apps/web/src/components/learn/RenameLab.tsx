"use client";

import clsx from "clsx";
import { useState } from "react";

/**
 * A field renamed in a FastAPI backend, one step at a time: what each file says, what the terminal prints, and what a
 * visitor sees. The warnings are what `spidder check` printed for the chapter's own page. The answers of `--check` for
 * the app itself are copied from a real run, since the demo script doesn't run a backend.
 */

type Field = "copies" | "copies_left";
type Stage = {
  /** The button that leads to this stage. */
  action: string;
  title: string;
  body: string;
  backend: Field;
  api: Field;
  page: Field;
  command: string;
  output: string;
  left: string | null;
};

const CHECK = "spidder api backend.main:app --out web/api.py --check";
const MAKE = "spidder api backend.main:app --out web/api.py";

function stages(renamed: string, current: string): Stage[] {
  return [
    {
      action: "Start again",
      title: "Everything agrees",
      body: "The backend, api.py and the page all say copies.",
      backend: "copies",
      api: "copies",
      page: "copies",
      command: CHECK,
      output: "web/api.py is up to date.",
      left: "1 left",
    },
    {
      action: "1. Rename it in the backend",
      title: "The backend moves on",
      body: "The page still asks for copies, which the backend no longer sends. The number is gone from the page, and --check says that api.py is old.",
      backend: "copies_left",
      api: "copies",
      page: "copies",
      command: CHECK,
      output: `error: web/api.py isn't what backend.main:app gives. To make it, run: ${MAKE}`,
      left: null,
    },
    {
      action: "2. Make api.py again",
      title: "spidder names the lines",
      body: "Now api.py has the new name, so spidder knows which lines of the page still have the old one.",
      backend: "copies_left",
      api: "copies_left",
      page: "copies",
      command: "spidder check",
      output: renamed,
      left: null,
    },
    {
      action: "3. Fix the page",
      title: "Everything agrees again",
      body: "Two lines changed in the page, and the number is back. You didn't have to search for them.",
      backend: "copies_left",
      api: "copies_left",
      page: "copies_left",
      command: "spidder check",
      output: current,
      left: "1 left",
    },
  ];
}

function File({ name, line, field, wanted }: { name: string; line: [string, string]; field: Field; wanted: Field }) {
  const agrees = field === wanted;
  return (
    <div
      className={clsx(
        "min-w-0 rounded-lg border px-3 py-2.5 transition-colors duration-300",
        agrees ? "border-emerald-400/30 bg-emerald-400/[0.05]" : "border-venom/50 bg-venom/[0.08]",
      )}
    >
      <p className="flex items-center justify-between gap-2 font-mono text-[11.5px] text-silk-3">
        <span className="truncate">{name}</span>
        <span className={agrees ? "text-emerald-300" : "text-venom-bright"}>{agrees ? "up to date" : "old name"}</span>
      </p>
      <p className="mt-1.5 overflow-x-auto font-mono text-[13px] whitespace-pre text-silk">
        {line[0]}
        <span className={clsx("rounded px-0.5", agrees ? "bg-emerald-400/15 text-emerald-200" : "bg-venom/25 text-white")}>{field}</span>
        {line[1]}
      </p>
    </div>
  );
}

export function RenameLab({ renamed, current }: { renamed: string; current: string }) {
  const all = stages(renamed, current);
  const [at, setAt] = useState(0);
  const stage = all[at];
  const next = all[(at + 1) % all.length];

  return (
    <div className="keep-dark my-8 overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
        <div className="flex items-center gap-1.5" aria-hidden>
          {all.map((s, i) => (
            <span key={s.title} className={clsx("h-1.5 w-7 rounded-full transition-colors", i <= at ? "bg-venom-bright" : "bg-white/10")} />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setAt((at + 1) % all.length)}
          className="rounded-lg bg-venom px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-venom-bright"
        >
          {next.action}
        </button>
      </div>

      <div className="p-4 sm:p-5">
        <div aria-live="polite">
          <p className="text-[15px] font-semibold text-silk">{stage.title}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-silk-2">{stage.body}</p>
        </div>

        <div className="mt-4 grid gap-2.5 md:grid-cols-3">
          <File name="backend/main.py" line={["    ", ": int"]} field={stage.backend} wanted={stage.backend} />
          <File name="web/api.py" line={["    ", ": int"]} field={stage.api} wanted={stage.backend} />
          <File name="web/app.py" line={["book['", "']"]} field={stage.page} wanted={stage.backend} />
        </div>

        <div className="mt-4 grid gap-2.5 md:grid-cols-[1.7fr_1fr]">
          <div className="min-w-0 rounded-lg border border-white/[0.08] bg-ink-950 px-3 py-2.5">
            <p className="text-[11px] tracking-wide text-silk-3 uppercase">Terminal</p>
            <pre className="mt-1.5 font-mono text-[12px] leading-relaxed break-words whitespace-pre-wrap text-silk-2">
              <span className="text-silk-3">$ </span>
              <span className="text-silk">{stage.command}</span>
              {"\n"}
              {stage.output}
            </pre>
          </div>
          <div className="min-w-0 rounded-lg border border-white/[0.08] bg-ink-950 px-3 py-2.5">
            <p className="text-[11px] tracking-wide text-silk-3 uppercase">What a visitor sees</p>
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <span>
                <span className="block text-[13.5px] font-medium text-silk">Kindred</span>
                <span className="block text-[12px] text-silk-3">Octavia E. Butler</span>
              </span>
              {stage.left ? (
                <span className="text-[12.5px] text-silk-2">{stage.left}</span>
              ) : (
                <span className="rounded border border-dashed border-venom/60 px-2 py-0.5 text-[12px] text-venom-bright">nothing here</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
