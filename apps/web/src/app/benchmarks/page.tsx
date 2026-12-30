import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { MeasureChart, type ChartMeasure } from "@/components/benchmarks/MeasureChart";
import { A, C, List, P, Strong, Table } from "@/components/docs/prose";
import { Footer } from "@/components/site/Footer";
import { benchmark, frameworks, isSpidder, measures, others, result, show, type Framework, type Stat } from "@/lib/benchmarks";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Benchmarks: spidder, Streamlit, Reflex, Dash and more",
  description:
    "One small app written in ten Python web frameworks and measured the same way: how fast it opens on a phone, what it downloads, how fast it searches, and where the others do better than spidder.",
  path: "/benchmarks",
});

const day = new Date(`${benchmark.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Pyodide is in the tables but not in the chart: its bar would be so long that the others' would vanish beside it. */
const chart: ChartMeasure[] = measures.map(({ id, label, unit, about, of }) => ({
  id,
  label,
  unit,
  about,
  rows: frameworks
    .filter((f) => f.id !== "pyodide")
    .map((f) => ({ id: f.id, name: f.name, ours: isSpidder(f), ...of(f) }))
    .sort((a, b) => (a.mid ?? Infinity) - (b.mid ?? Infinity)),
}));

/** A middle value, with the quickest and slowest run under it. */
function Runs({ stat }: { stat: Stat }) {
  return (
    <span className="block whitespace-nowrap tabular-nums">
      {show(stat.mid, "ms")}
      {stat.low != null && (
        <span className="block text-[12px] text-silk-3">
          {show(stat.low, "ms")} – {show(stat.high, "ms")}
        </span>
      )}
    </span>
  );
}

const name = (f: Framework) => <span className={isSpidder(f) ? "font-semibold whitespace-nowrap text-silk" : "whitespace-nowrap"}>{f.name}</span>;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-20 scroll-mt-24">
      <h2 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight font-semibold tracking-[-0.03em] text-balance">
        <a href={`#${id}`}>{title}</a>
      </h2>
      {children}
    </section>
  );
}

export default function BenchmarksPage() {
  return (
    <>
      <main id="main" tabIndex={-1} className="relative isolate overflow-x-clip pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          @@BODY@@
        </div>
      </main>
      <Footer />
    </>
  );
}
