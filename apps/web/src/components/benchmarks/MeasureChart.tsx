"use client";

import clsx from "clsx";
import { useState, type KeyboardEvent } from "react";
import { show, type Unit } from "@/lib/benchmarks";

export type ChartMeasure = {
  id: string;
  label: string;
  unit: Unit;
  about: string;
  rows: { id: string; name: string; ours: boolean; mid: number | null; low?: number; high?: number; failed?: number }[];
};

/** One measure at a time, the quickest first: spidder's rows in the accent colour, the rest in grey. */
export function MeasureChart({ measures }: { measures: ChartMeasure[] }) {
  const [active, setActive] = useState(measures[0].id);
  const measure = measures.find((m) => m.id === active) ?? measures[0];
  const max = Math.max(...measure.rows.map((r) => r.mid ?? 0));

  // Arrow keys move the choice, as a radio group's do.
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + measures.length) % measures.length;
    setActive(measures[next].id);
    (event.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  }

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-ink-900 p-5 sm:p-7">
      <div role="radiogroup" aria-label="What to compare" className="flex flex-wrap gap-1.5">
        {measures.map((m, index) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={m.id === active}
            tabIndex={m.id === active ? 0 : -1}
            onClick={() => setActive(m.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={clsx(
              "rounded-lg border px-3 py-1.5 text-[13.5px] font-medium transition-colors",
              m.id === active ? "border-white/15 bg-white/[0.08] text-silk" : "border-white/[0.07] text-silk-2 hover:border-white/15 hover:text-silk",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <p className="mt-5 max-w-2xl text-[14.5px] leading-relaxed text-pretty text-silk-2">
        {measure.about} <span className="text-silk">Shorter is better.</span>
      </p>

      <ul className="mt-6 flex flex-col gap-1" aria-label={measure.label}>
        {measure.rows.map((row) => (
          <Row key={row.id} row={row} unit={measure.unit} max={max} />
        ))}
      </ul>
    </div>
  );
}

function Row({ row, unit, max }: { row: ChartMeasure["rows"][number]; unit: Unit; max: number }) {
  const range = row.low != null && row.high != null && unit === "ms" ? `${show(row.low, unit)} to ${show(row.high, unit)} in the runs` : null;
  return (
    <li
      title={range ?? undefined}
      className="grid items-center gap-x-3 gap-y-1 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-white/[0.03] sm:grid-cols-[minmax(0,10rem)_1fr]"
    >
      <span className={clsx("text-[13.5px] leading-tight", row.ours ? "font-semibold text-silk" : "text-silk-2")}>{row.name}</span>
      {/* The value has its own room on the right, so the bars keep their true lengths: the longest one is the full width. */}
      <span className="flex items-center pr-[4.6rem]">
        <span
          aria-hidden
          className={clsx("h-4 min-w-[3px] shrink-0 rounded-r-[4px] transition-[width] duration-500 ease-silk motion-reduce:transition-none", row.ours ? "bg-venom" : "bg-silk-3/60")}
          style={{ width: `${((row.mid ?? 0) / max) * 100}%` }}
        />
        <span className={clsx("-mr-[4.6rem] w-[4.6rem] shrink-0 pl-2.5 text-[13px] whitespace-nowrap tabular-nums", row.ours ? "font-semibold text-silk" : "text-silk-2")}>
          {show(row.mid, unit)}
        </span>
      </span>
    </li>
  );
}
