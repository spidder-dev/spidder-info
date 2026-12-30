import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Grow, GrowTogether } from "@/components/benchmarks/Grow";
import { Race } from "@/components/benchmarks/Race";
import { Reveal } from "@/components/site/Reveal";
import { seconds } from "@/lib/benchmark-format";
import { result, type Framework } from "@/lib/benchmarks";

/**
 * The same app in five frameworks, each result drawn as what it measures: a race for time, squares for size, a dot for
 * every megabyte. The numbers are the ones on /benchmarks, where every framework and every run is.
 */

type Row = { name: string; ours: boolean; value: number; text: string; note?: string };

const RIVALS = ["fasthtml", "dash", "reflex", "streamlit"];

/** One result of the five, least first. `ours` is spidder's app: with a FastAPI server only where the data is on one. */
function rows(of: (f: Framework) => number, text: (n: number) => string, ours = "spidder"): Row[] {
  return [ours, ...RIVALS]
    .map((id) => {
      const f = result(id);
      return { name: id === ours ? "spidder" : f.name, ours: id === ours, value: of(f), text: text(of(f)), note: id === "spidder-api" ? "+ FastAPI" : undefined };
    })
    .sort((a, b) => a.value - b.value);
}

const whole = (n: number) => Math.round(n).toLocaleString("en-US");
const secs = (ms: number | null) => (ms ?? 0) / 1000;

const ready = rows((f) => secs(f.main.phone.usable.mid), seconds);
const download = rows((f) => (f.main.bytes.mid ?? 0) / 1000, whole);
const install = rows((f) => f.footprint.install_mb + (f.footprint.project_mb ?? 0), whole);
const table = rows((f) => secs(f.table.phone.usable.mid), seconds);
const search = rows((f) => secs(f.big.phone.search.mid), seconds, "spidder-api");
/** spidder's built page is plain files, which any file host serves: there is no server of the app's own to run. */
const server = rows((f) => (f.id === "spidder" ? 0 : f.main.idle_mb), whole);

const said = (row: Row, unit: string) => `${row.name}${row.note ? ` ${row.note}` : ""} ${row.text} ${unit}`;

function Card({ title, unit, list, spoken, className, children }: { title: string; unit: string; list: Row[]; spoken: string; className?: string; children: ReactNode }) {
  return (
    <div className={clsx("flex min-w-0 flex-col gap-5 rounded-[20px] border border-white/[0.09] bg-ink-900 p-5 sm:p-6", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[18px] font-semibold tracking-[-0.015em]">{title}</h3>
        <span className="text-[14px] text-silk-2">{unit}</span>
      </div>
      <div role="img" aria-label={`${title}: ${list.map((r) => said(r, spoken)).join(", ")}`} className="mt-auto">
        {children}
      </div>
    </div>
  );
}

/** Values over columns or stacks of dots, names under them. */
function Upright({ list, children }: { list: Row[]; children: (row: Row) => ReactNode }) {
  return (
    <div aria-hidden className="flex flex-col gap-2.5">
      <GrowTogether className="flex h-[220px] items-end gap-2 border-b border-white/20 sm:h-[290px]">
        {list.map((row) => (
          <div key={row.name} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
            <span className={clsx("leading-none font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums", row.ours ? "text-[20px] text-venom-bright" : "text-[15px]")}>
              {row.text}
            </span>
            {children(row)}
          </div>
        ))}
      </GrowTogether>
      <div className="flex gap-2">
        {list.map((row) => (
          <span key={row.name} className={clsx("relative min-w-0 flex-1 text-center text-[clamp(11px,2.9vw,12px)] leading-[1.3] whitespace-nowrap", row.ours ? "font-semibold" : "text-silk-2")}>
            {row.name}
            {/* In the card's own padding, so that every graph in the row stands on the same line. */}
            {row.note && <span className="absolute inset-x-0 top-full text-[11px] font-normal">{row.note}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function Columns({ list }: { list: Row[] }) {
  const max = Math.max(...list.map((r) => r.value));
  return (
    <Upright list={list}>
      {(row) => (
        <Grow
          from="foot"
          className={clsx("block w-full rounded-t-md", row.ours ? "bg-venom" : "bg-silk-3")}
          style={{ height: `calc((100% - 30px) * ${row.value / max})` }}
        />
      )}
    </Upright>
  );
}

/** One dot for every megabyte, nine in a row; the row on top holds what is left over. */
function Dots({ list }: { list: Row[] }) {
  const dots = (across: number, down: number) => (
    <span
      className="block"
      style={{
        width: `calc(${across} * var(--dot))`,
        height: `calc(${down} * var(--dot))`,
        backgroundImage: "radial-gradient(circle, currentColor 34%, transparent 42%)",
        backgroundSize: "var(--dot) var(--dot)",
      }}
    />
  );
  return (
    <div className="[--dot:4px] sm:[--dot:5.5px]">
      <Upright list={list}>
        {(row) => {
          const count = Math.round(row.value);
          return (
            <span className={clsx("block", row.ours ? "text-venom" : "text-silk-3")}>
              {count % 9 > 0 && dots(count % 9, 1)}
              {dots(9, Math.floor(count / 9))}
            </span>
          );
        }}
      </Upright>
    </div>
  );
}

/** Squares inside one another, their areas to scale. Each is a veil over the ones behind it, so both themes work. */
function Squares({ list }: { list: Row[] }) {
  const max = Math.max(...list.map((r) => r.value));
  const side = (row: Row) => 100 * Math.sqrt(row.value / max);
  const veils = ["bg-silk-3/15", "bg-silk-3/20", "bg-silk-3/25", "bg-silk-3/60"];
  const [first, second] = list;
  return (
    <div aria-hidden className="relative mx-auto aspect-square w-full max-w-[326px] text-[13px] leading-[18px] whitespace-nowrap">
      {[...list].reverse().map((row, i) => (
        <span
          key={row.name}
          className={clsx("absolute bottom-0 left-0 rounded", row.ours ? "bg-venom" : veils[i])}
          style={{ width: `${side(row)}%`, height: `${side(row)}%` }}
        />
      ))}
      {list.slice(2).map((row) => (
        <span key={row.name} className="absolute left-2.5" style={{ bottom: `calc(${side(row)}% - 23px)` }}>
          {row.name} <b className="font-semibold tabular-nums">{row.text}</b>
        </span>
      ))}
      {/* The two smallest have no room inside: their names stand beside the second one. */}
      <span className="absolute" style={{ left: `calc(${side(second)}% + 9px)`, bottom: `calc(${side(second)}% - 20px)` }}>
        {second.name} <b className="font-semibold tabular-nums">{second.text}</b>
      </span>
      <span className="absolute bottom-[3px] font-semibold tabular-nums" style={{ left: `calc(${side(second)}% + 9px)` }}>
        {first.name} {first.text}
      </span>
    </div>
  );
}

function Server({ list }: { list: Row[] }) {
  const max = Math.max(...list.map((r) => r.value));
  return (
    <div className="grid items-center gap-x-10 gap-y-6 rounded-[20px] border border-white/[0.09] bg-ink-900 p-5 sm:p-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div>
        <h3 className="text-[clamp(1.75rem,3.4vw,2.6rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance">No server needed.</h3>
        <p className="mt-2.5 text-[14px] text-silk-2">MB of memory your app&apos;s server uses</p>
      </div>
      <div role="img" aria-label={`Server memory: ${list.map((r) => said(r, "MB")).join(", ")}`}>
        <GrowTogether className="flex flex-col gap-2">
          {list.map((row) => (
            <div key={row.name} className="grid grid-cols-[4.75rem_1fr] items-center gap-3">
              <span className={clsx("text-[13.5px]", row.ours ? "font-semibold" : "text-silk-2")}>{row.name}</span>
              <span className="flex h-7 items-center gap-2.5 border-l border-white/20 pr-12">
                {row.value > 0 && <Grow from="left" className="block h-full shrink-0 rounded-r-md bg-silk-3" style={{ width: `${(100 * row.value) / max}%` }} />}
                <span className={clsx("font-semibold tabular-nums", row.ours ? "pl-2.5 text-[20px] leading-none text-venom-bright" : "-mr-12 text-[15px]")}>{row.text}</span>
              </span>
            </div>
          ))}
        </GrowTogether>
      </div>
    </div>
  );
}

export function Compare() {
  return (
    <section id="compare" className="relative scroll-mt-20 py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h2 className="text-[clamp(2.1rem,5vw,3.75rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance">Same app. Five frameworks.</h2>
            <p className="mt-3 text-[16px] text-silk-2">Less is better in every graph.</p>
          </div>
          <Link href="/benchmarks" className="group flex items-center gap-1.5 py-2 text-[15px] font-medium underline-offset-4 hover:underline">
            All benchmarks
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Reveal>

        <Reveal delay={0.08} className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 rounded-[20px] border border-white/[0.09] bg-ink-900 p-5 sm:p-6">
            <Race title="Ready on a phone" rows={ready.map((r) => ({ name: r.name, ours: r.ours, seconds: r.value }))} />
          </div>
          <Card title="Download" unit="KB, drawn to size" spoken="KB" list={download}>
            <Squares list={download} />
          </Card>
        </Reveal>
        <Reveal delay={0.08} className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Card title="Install" unit="1 dot = 1 MB" spoken="MB" list={install}>
            <Dots list={install} />
          </Card>
          <Card title="Table of 1,000 rows" unit="seconds" spoken="seconds" list={table}>
            <Columns list={table} />
          </Card>
          <Card title="Search 5,000 people" unit="seconds" spoken="seconds" list={search} className="md:max-lg:col-span-2">
            <Columns list={search} />
          </Card>
        </Reveal>
        <Reveal delay={0.08} className="mt-5">
          <Server list={server} />
        </Reveal>
      </div>
    </section>
  );
}
