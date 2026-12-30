"use client";

import clsx from "clsx";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { seconds } from "@/lib/benchmark-format";

export type RaceRow = { name: string; ours: boolean; seconds: number };

/** The room to the right of the longest bar, for its name and time. */
const ROOM = 1.28;

/**
 * Loading times at their real speed: every bar grows for as long as that page takes to be ready. It starts when it is
 * first seen, and again at a press of Replay. The page's HTML, and a reader who asked for less motion, have it finished.
 */
export function Race({ title, rows }: { title: string; rows: RaceRow[] }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, margin: "0px 0px -12% 0px" });
  const still = useReducedMotion();
  const [run, setRun] = useState(0);
  const last = Math.max(...rows.map((r) => r.seconds));
  const clock = useMotionValue(last);

  useEffect(() => {
    if (!seen || (still && run === 0)) return;
    clock.set(0);
    const playing = animate(clock, last, { duration: last, ease: "linear" });
    return () => playing.stop();
  }, [seen, still, run, clock, last]);

  const ticks = Array.from({ length: Math.floor(last / 2) + 1 }, (_, i) => i * 2);
  const at = (s: number) => `${(100 * s) / (last * ROOM)}%`;

  return (
    <div ref={box} className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-[18px] font-semibold tracking-[-0.015em]">{title}</h3>
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          className="-my-2 h-11 rounded-[10px] border border-white/20 px-4 text-[14px] font-medium transition-colors hover:border-white/40"
        >
          Replay
        </button>
      </div>
      <div role="img" aria-label={`${title}: ${rows.map((r) => `${r.name} ${seconds(r.seconds)} seconds`).join(", ")}`} className="flex grow flex-col gap-2.5">
        <div className="relative flex grow flex-col justify-around gap-2.5 py-3 sm:gap-3">
          {ticks.map((t) => (
            <span key={t} aria-hidden className={clsx("absolute inset-y-0 border-l", t === 0 ? "border-white/25" : "border-white/[0.07]")} style={{ left: at(t) }} />
          ))}
          {rows.map((row) => (
            <Lane key={row.name} row={row} clock={clock} scale={last * ROOM} />
          ))}
        </div>
        <div aria-hidden className="relative h-[18px] text-[12.5px] text-silk-2 tabular-nums">
          {ticks.map((t) => (
            <span key={t} className="absolute" style={{ left: at(t) }}>
              {t} s
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Lane({ row, clock, scale }: { row: RaceRow; clock: MotionValue<number>; scale: number }) {
  const width = useTransform(clock, (t) => `${(100 * Math.min(t, row.seconds)) / scale}%`);
  const time = useTransform(clock, (t) => (t < row.seconds ? t.toFixed(1) : seconds(row.seconds)));
  return (
    <div aria-hidden className="relative flex h-10 items-center gap-3 sm:h-[46px]">
      <motion.span className={clsx("h-full shrink-0 rounded-r-md", row.ours ? "bg-venom" : "bg-silk-3")} style={{ width }} />
      <span className="flex flex-col">
        <motion.span
          className={clsx("leading-none font-semibold tracking-[-0.02em] tabular-nums", row.ours ? "text-[22px] text-venom-bright" : "text-[19px]")}
        >
          {time}
        </motion.span>
        <span className={clsx("mt-1 text-[13px] leading-none whitespace-nowrap", row.ours ? "font-semibold" : "text-silk-2")}>{row.name}</span>
      </span>
    </div>
  );
}
