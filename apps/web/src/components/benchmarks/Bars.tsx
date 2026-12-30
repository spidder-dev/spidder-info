import clsx from "clsx";
import { show, type Unit } from "@/lib/benchmark-format";
import { frameworks, isSpidder, type Framework, type Stat } from "@/lib/benchmarks";
import { Grow, GrowTogether } from "./Grow";

/** One result for every framework, the least first: spidder's two apps in red, the rest in grey. */
export function Bars({ title, about, unit, of, zero }: { title: string; about: string; unit: Unit; of: (f: Framework) => Stat | number | null; zero?: string }) {
  const rows = frameworks
    // Pyodide is in the tables only: its bars are so long that the others would vanish beside them.
    .filter((f) => f.id !== "pyodide")
    .flatMap((f) => {
      const got = of(f);
      const mid = typeof got === "number" ? got : got?.mid;
      return mid == null ? [] : [{ id: f.id, name: f.name, ours: isSpidder(f), mid }];
    })
    .sort((a, b) => a.mid - b.mid);
  const max = Math.max(...rows.map((r) => r.mid));
  const said = (mid: number) => (mid === 0 && zero ? zero : show(mid, unit));

  return (
    <figure className="min-w-0 rounded-[20px] border border-white/[0.09] bg-ink-900 p-5 sm:p-6">
      <figcaption>
        <h3 className="text-[18px] leading-tight font-semibold tracking-[-0.015em]">{title}</h3>
        <p className="mt-1.5 text-[14px] text-silk-2">{about}</p>
      </figcaption>
      <GrowTogether>
        <ul className="mt-5 flex flex-col gap-1.5">
          {rows.map((row) => (
            <li key={row.id} className="grid grid-cols-[7.6rem_1fr] items-center gap-3 text-[13px]">
              <span className={clsx("whitespace-nowrap", row.ours ? "font-semibold" : "text-silk-2")}>{row.name}</span>
              {/* The value has its own room on the right, so the bars keep their true lengths: the longest is the full width. */}
              <span className="flex h-5 items-center border-l border-white/20 pr-[4.25rem]">
                {row.mid > 0 && (
                  <Grow
                    from="left"
                    className={clsx("block h-full shrink-0 rounded-r-[4px]", row.ours ? "bg-venom" : "bg-silk-3")}
                    style={{ width: `max(${(100 * row.mid) / max}%, 2px)` }}
                  />
                )}
                <span className={clsx("-mr-[4.25rem] pl-2 whitespace-nowrap tabular-nums", row.ours ? "font-semibold text-venom-bright" : "text-silk")}>{said(row.mid)}</span>
              </span>
            </li>
          ))}
        </ul>
      </GrowTogether>
    </figure>
  );
}
