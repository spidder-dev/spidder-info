import clsx from "clsx";
import { ArrowRight } from "lucide-react";
import { Fragment, type ReactNode } from "react";

/** One place in the flow: who or where it is, and what is there. */
export type Stop = { where: string; what: ReactNode; note: ReactNode; /** The one the guide is about, in red. */ main?: boolean };

/**
 * How the parts of an app fit together: boxes read from left to right, or from top to bottom on a phone. `arrows` says
 * what happens between each box and the next. Without it the boxes are choices, with "or" between them.
 */
export function Flow({ stops, arrows }: { stops: Stop[]; arrows?: string[] }) {
  return (
    <ol className="my-6 flex flex-col sm:flex-row sm:items-stretch">
      {stops.map((stop, i) => (
        <Fragment key={stop.where}>
          {i > 0 && (
            <li className={clsx("flex shrink-0 items-center justify-center gap-2 py-3 text-center sm:flex-col sm:gap-1 sm:px-2 sm:py-0", arrows ? "sm:w-24" : "sm:w-11")}>
              {arrows && <ArrowRight aria-hidden className="size-4 rotate-90 text-venom-bright sm:rotate-0" />}
              <span className="font-mono text-[11.5px] leading-snug text-silk-2">{arrows?.[i - 1] ?? "or"}</span>
            </li>
          )}
          <li className={clsx("flex-1 rounded-xl border p-4", stop.main ? "border-venom/40 bg-venom/[0.06]" : "border-white/10 bg-white/[0.02]")}>
            <p className="text-[12px] text-silk-2">{stop.where}</p>
            <p className="mt-1 text-[15.5px] leading-snug font-semibold text-silk">{stop.what}</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-silk-2">{stop.note}</p>
          </li>
        </Fragment>
      ))}
    </ol>
  );
}
