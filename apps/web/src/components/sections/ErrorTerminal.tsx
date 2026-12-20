"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

export type CapturedError = { id: string; label: string; file: string; output: string };

/** Colour a rustc-style report: the headline, the location, the gutter, the caret and the help line. */
export function Report({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => {
        let node: React.ReactNode = line;
        if (line.startsWith("error:")) {
          const rest = line.slice("error:".length);
          node = (
            <>
              <span className="font-semibold text-venom-bright">error:</span>
              <span className="text-silk">
                {rest.split(/(`[^`]+`)/).map((part, j) =>
                  part.startsWith("`") ? (
                    <span key={j} className="text-[#e9d8bd]">
                      {part}
                    </span>
                  ) : (
                    part
                  ),
                )}
              </span>
            </>
          );
        } else if (/^\s*-->/.test(line)) {
          node = <span className="text-sky-300/80">{line}</span>;
        } else if (/^\s*\|\s*\^+\s*$/.test(line)) {
          const caret = line.indexOf("^");
          node = (
            <>
              <span className="text-silk-3">{line.slice(0, caret)}</span>
              <span className="font-bold text-venom-bright">{line.slice(caret)}</span>
            </>
          );
        } else if (/^\s*= help:/.test(line)) {
          // "= help: did you mean `count`?", from spidder 0.13.0.
          const help = line.indexOf("help:");
          node = (
            <>
              <span className="text-silk-3">{line.slice(0, help)}</span>
              <span className="font-semibold text-sky-300/90">help:</span>
              <span className="text-silk-2">
                {line
                  .slice(help + "help:".length)
                  .split(/(`[^`]+`)/)
                  .map((part, j) =>
                    part.startsWith("`") ? (
                      <span key={j} className="text-[#e9d8bd]">
                        {part}
                      </span>
                    ) : (
                      part
                    ),
                  )}
              </span>
            </>
          );
        } else if (/^\s*\d*\s*\|/.test(line)) {
          const bar = line.indexOf("|");
          node = (
            <>
              <span className="text-silk-3">{line.slice(0, bar + 1)}</span>
              <span className="text-silk-2">{line.slice(bar + 1)}</span>
            </>
          );
        }
        return (
          <span key={i} className="block min-h-[1.7em]">
            {node}
          </span>
        );
      })}
    </>
  );
}

export function ErrorTerminal({ errors }: { errors: CapturedError[] }) {
  const [active, setActive] = useState(errors[0].id);
  const error = errors.find((e) => e.id === active) ?? errors[0];

  return (
    <div className="keep-dark overflow-hidden rounded-2xl border border-white/10 bg-[#07070a] shadow-[0_40px_100px_-40px_rgba(0,0,0,1)]">
      <div className="flex flex-wrap items-center gap-1 border-b border-white/[0.07] bg-ink-900 px-2 py-2">
        {errors.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => setActive(e.id)}
            aria-pressed={e.id === active}
            className={clsx(
              "rounded-lg px-3 py-1.5 text-[12.5px] transition-colors",
              e.id === active ? "bg-white/[0.08] text-silk" : "text-silk-3 hover:text-silk-2",
            )}
          >
            {e.label}
          </button>
        ))}
      </div>
      <div className="min-h-[248px] overflow-x-auto p-5 font-mono text-[12.5px] leading-[1.7]" data-lenis-prevent-horizontal>
        <div className="text-silk-3">
          <span className="text-venom-bright">$</span> spidder {error.file}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.pre
            key={error.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="mt-2 whitespace-pre-wrap"
          >
            <Report text={error.output} />
          </motion.pre>
        </AnimatePresence>
        <div className="mt-3 text-silk-3">
          <span className="text-venom-bright">$</span>{" "}
          <span className="inline-block h-[1.1em] w-[0.55em] translate-y-[3px] animate-pulse bg-silk-2" />
        </div>
      </div>
    </div>
  );
}
