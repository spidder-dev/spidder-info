"use client";

import clsx from "clsx";
import { Check, ChevronDown, Dumbbell } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { chapterHref, chapters, type ChapterSlug } from "@/lib/learn";
import { setDone, useDone } from "./progress";

function ChapterLinks({ current, onPick }: { current?: ChapterSlug; onPick?: () => void }) {
  const done = useDone();
  return (
    <ol className="flex flex-col gap-0.5">
      {chapters.map((c, i) => {
        const isCurrent = c.slug === current;
        const isDone = done.includes(c.slug);
        return (
          <li key={c.slug}>
            <Link
              href={chapterHref(c.slug)}
              onClick={onPick}
              aria-current={isCurrent ? "page" : undefined}
              className={clsx(
                "flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors",
                isCurrent ? "bg-white/[0.06] text-silk" : "text-silk-3 hover:bg-white/[0.03] hover:text-silk-2",
              )}
            >
              <span
                className={clsx(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px]",
                  isDone ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300" : isCurrent ? "border-venom-bright text-venom-bright" : "border-white/15",
                )}
              >
                {isDone ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="leading-snug">{c.title}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function ProgressBar() {
  const done = useDone().filter((s) => chapters.some((c) => c.slug === s));
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11.5px] text-silk-3">
        <span>Your progress</span>
        <span className="font-mono tabular-nums">
          {done.length}/{chapters.length}
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full bg-venom-bright transition-[width] duration-500" style={{ width: `${(done.length / chapters.length) * 100}%` }} />
      </div>
    </div>
  );
}

/** The course outline: sticky on wide screens. */
export function ChapterSidebar({ current }: { current?: ChapterSlug }) {
  return (
    <aside className="no-scrollbar sticky top-28 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto pb-10 lg:block" data-lenis-prevent>
      <Link href="/docs/learn" className="block px-2.5 text-[11px] font-medium tracking-[0.12em] text-silk-3 uppercase hover:text-silk-2">
        Learn spidder
      </Link>
      <div className="mt-4 px-2.5">
        <ProgressBar />
      </div>
      <div className="mt-5">
        <ChapterLinks current={current} />
      </div>
      <Link
        href="/docs/learn/practice"
        className="mt-4 flex items-center gap-3 rounded-lg border-t border-white/[0.06] px-2.5 pt-4 pb-2 text-[13.5px] text-silk-3 transition-colors hover:text-silk-2"
      >
        <Dumbbell aria-hidden className="size-4 shrink-0" />
        Practice projects
      </Link>
    </aside>
  );
}

/** The course outline, collapsed, on narrow screens. */
export function ChapterMobileNav({ current }: { current?: ChapterSlug }) {
  const [open, setOpen] = useState(false);
  const index = chapters.findIndex((c) => c.slug === current);
  return (
    <div className="sticky top-[76px] z-30 -mx-5 mb-10 border-y border-white/[0.07] bg-ink-950/90 px-5 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-12 w-full items-center justify-between text-[13.5px]">
        <span className="truncate text-silk-3">
          {index >= 0 ? (
            <>
              Chapter {index + 1} of {chapters.length}: <span className="text-silk">{chapters[index].title}</span>
            </>
          ) : (
            "All chapters"
          )}
        </span>
        <ChevronDown className={clsx("size-4 shrink-0 text-silk-3 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="no-scrollbar max-h-[65vh] overflow-y-auto pt-1 pb-5" data-lenis-prevent>
          <div className="mb-4 px-2.5">
            <ProgressBar />
          </div>
          <ChapterLinks current={current} onPick={() => setOpen(false)} />
          <Link
            href="/docs/learn/practice"
            onClick={() => setOpen(false)}
            className="mt-3 flex items-center gap-3 border-t border-white/[0.06] px-2.5 pt-3 text-[13.5px] text-silk-3 hover:text-silk-2"
          >
            <Dumbbell aria-hidden className="size-4 shrink-0" />
            Practice projects
          </Link>
        </div>
      )}
    </div>
  );
}

/** Mark the current chapter done, or not. */
export function MarkComplete({ slug }: { slug: ChapterSlug }) {
  const isDone = useDone().includes(slug);
  return (
    <button
      type="button"
      onClick={() => setDone(slug, !isDone)}
      className={clsx(
        "flex h-11 items-center gap-2 rounded-xl border px-4 text-[14px] font-medium transition-colors",
        isDone
          ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/15"
          : "border-white/15 text-silk hover:border-white/30 hover:bg-white/[0.04]",
      )}
    >
      <Check className="size-4" />
      {isDone ? "Chapter done" : "Mark this chapter done"}
    </button>
  );
}

/** A course-page list of chapters with their done state. */
export function CourseChapters() {
  const done = useDone();
  return (
    <ol className="mt-8 grid gap-3 md:grid-cols-2">
      {chapters.map((c, i) => {
        const isDone = done.includes(c.slug);
        return (
          <li key={c.slug}>
            <Link
              href={chapterHref(c.slug)}
              className="group flex h-full gap-4 rounded-xl border border-white/[0.07] bg-ink-900 p-5 transition-colors hover:border-venom/40"
            >
              <span
                className={clsx(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg border font-mono text-[13px]",
                  isDone ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-ink-850 text-silk",
                )}
              >
                {isDone ? <Check className="size-4" /> : String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[15.5px] font-semibold text-silk group-hover:text-white">{c.title}</span>
                  <span className="shrink-0 font-mono text-[11px] text-silk-3">{c.minutes} min</span>
                </span>
                <span className="mt-1 block text-[13.5px] leading-relaxed text-silk-2">{c.summary}</span>
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {c.concepts.map((k) => (
                    <span key={k} className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-silk-3">
                      {k}
                    </span>
                  ))}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
