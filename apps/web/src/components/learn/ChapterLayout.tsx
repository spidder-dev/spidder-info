import clsx from "clsx";
import { ArrowLeft, ArrowRight, BookOpen, Dumbbell, Hammer } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/StructuredData";
import { chapterHref, chapterIndex, chapters, type ChapterSlug } from "@/lib/learn";
import { practiceAfter, practiceHome, practiceHref } from "@/lib/examples";
import { ChapterMobileNav, ChapterSidebar, MarkComplete } from "./ChapterNav";

/** The frame every chapter shares: outline, header, and the way on. */
export function ChapterLayout({ slug, learn, children }: { slug: ChapterSlug; learn: string[]; children: ReactNode }) {
  const i = chapterIndex(slug);
  const chapter = chapters[i];
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  const practice = practiceAfter(slug);

  return (
    <>
      <Breadcrumbs path={chapterHref(slug)} name={chapter.title} />
      <main id="main" tabIndex={-1} className="relative isolate pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[420px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[240px_minmax(0,1fr)] xl:gap-16">
            <ChapterSidebar current={slug} />

            <article className="min-w-0 max-w-[760px]">
              <ChapterMobileNav current={slug} />

              <header>
                <p className="eyebrow">
                  Chapter {i + 1} of {chapters.length} · {chapter.minutes} min
                </p>
                <h1 className="mt-4 text-[clamp(2rem,4.6vw,3.1rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance">
                  {chapter.title}
                </h1>
                <p className="mt-4 text-[17px] leading-relaxed text-pretty text-silk-2">{chapter.summary}</p>
                <div className="mt-7 rounded-xl border border-white/[0.07] bg-ink-900 p-5">
                  <p className="text-[12px] font-medium tracking-wide text-silk-3 uppercase">In this chapter you will</p>
                  <ul className="mt-3 flex flex-col gap-2">
                    {learn.map((item) => (
                      <li key={item} className="flex gap-3 text-[14.5px] leading-relaxed text-silk-2">
                        <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-venom-bright" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </header>

              <div className="mt-4">{children}</div>

              <footer className="mt-16 border-t border-white/[0.06] pt-10">
                {practice.length > 0 && (
                  <section aria-labelledby="practise" className="mb-10 rounded-xl border border-white/[0.07] bg-ink-900 p-5">
                    <div className="flex items-center gap-2.5">
                      <Dumbbell aria-hidden className="size-4 text-venom-bright" />
                      <h2 id="practise" className="text-[15px] font-semibold text-silk">
                        Practise what you&apos;ve learned
                      </h2>
                    </div>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-silk-2">
                      You now know everything {practice.length === 1 ? "this project uses" : "these projects use"}. Build{" "}
                      {practice.length === 1 ? "it" : "one"}, then try the tasks at the end.
                    </p>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {practice.map((e) => (
                        <li key={e.id}>
                          <Link
                            href={practiceHref(e.id)}
                            className="flex h-full flex-col gap-1 rounded-lg border border-white/[0.07] px-4 py-3 transition-colors hover:border-venom/40"
                          >
                            <span className="flex items-baseline justify-between gap-3">
                              <span className="text-[14.5px] font-medium text-silk">{e.title}</span>
                              <span className="shrink-0 font-mono text-[11px] text-silk-3">{e.practise.length} tasks</span>
                            </span>
                            <span className="text-[13px] leading-relaxed text-silk-3">{e.summary}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={practiceHome} className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-silk-3 hover:text-silk">
                      All practice projects <ArrowRight className="size-3.5" />
                    </Link>
                  </section>
                )}
                <MarkComplete slug={slug} />
                <nav aria-label="Chapters" className="mt-8 grid gap-3 sm:grid-cols-2">
                  {prev ? (
                    <Link href={chapterHref(prev.slug)} className="group rounded-xl border border-white/[0.07] p-4 hover:border-white/20">
                      <span className="flex items-center gap-1.5 text-[12px] text-silk-3">
                        <ArrowLeft className="size-3.5" /> Previous
                      </span>
                      <span className="mt-1 block text-[15px] font-medium text-silk-2 group-hover:text-silk">{prev.title}</span>
                    </Link>
                  ) : (
                    <Link href="/docs/learn" className="group rounded-xl border border-white/[0.07] p-4 hover:border-white/20">
                      <span className="flex items-center gap-1.5 text-[12px] text-silk-3">
                        <ArrowLeft className="size-3.5" /> Course overview
                      </span>
                      <span className="mt-1 block text-[15px] font-medium text-silk-2 group-hover:text-silk">Learn spidder</span>
                    </Link>
                  )}
                  {next ? (
                    <Link href={chapterHref(next.slug)} className="group rounded-xl border border-venom/30 bg-venom/[0.05] p-4 text-right hover:border-venom/60">
                      <span className="flex items-center justify-end gap-1.5 text-[12px] text-venom-bright">
                        Next <ArrowRight className="size-3.5" />
                      </span>
                      <span className="mt-1 block text-[15px] font-medium text-silk">{next.title}</span>
                    </Link>
                  ) : (
                    <Link href="/docs" className="group rounded-xl border border-venom/30 bg-venom/[0.05] p-4 text-right hover:border-venom/60">
                      <span className="flex items-center justify-end gap-1.5 text-[12px] text-venom-bright">
                        Keep going <ArrowRight className="size-3.5" />
                      </span>
                      <span className="mt-1 block text-[15px] font-medium text-silk">The reference docs</span>
                    </Link>
                  )}
                </nav>
              </footer>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

/**
 * A part of a chapter. Every chapter teaches in the same rhythm: a concept, explained,
 * then the same concept built. The badge says which one the reader is in.
 */
export function Part({ id, kind, title, children }: { id: string; kind: "concept" | "build"; title: string; children: ReactNode }) {
  const Icon = kind === "concept" ? BookOpen : Hammer;
  return (
    <section id={id} className="scroll-mt-28 pt-14">
      <p
        className={clsx(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] tracking-[0.12em] uppercase",
          kind === "concept" ? "border-sky-400/30 bg-sky-400/[0.07] text-sky-300" : "border-venom/30 bg-venom/[0.07] text-venom-bright",
        )}
      >
        <Icon className="size-3.5" />
        {kind === "concept" ? "Concept" : "Build it"}
      </p>
      <h2 className="group mt-4 text-[clamp(1.5rem,2.8vw,1.95rem)] leading-tight font-semibold tracking-[-0.03em]">
        <a href={`#${id}`}>
          {title}
          <span aria-hidden className="ml-2 text-silk-3 opacity-0 transition-opacity group-hover:opacity-100">
            #
          </span>
        </a>
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A word from the vocabulary, defined where it is first taught. */
export function Definition({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="my-6 rounded-xl border border-sky-400/25 bg-sky-400/[0.04] p-5">
      <p className="font-mono text-[11px] tracking-[0.12em] text-sky-300 uppercase">Definition</p>
      <p className="mt-2 text-[17px] font-semibold text-silk">{term}</p>
      <div className="mt-1.5 text-[15px] leading-relaxed text-silk-2 [&_p]:my-0">{children}</div>
    </div>
  );
}

/** A plain-words picture: what happens, in order. */
export function Timeline({ steps }: { steps: { label: string; body: ReactNode }[] }) {
  return (
    <ol className="my-6 flex flex-col">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 && <span aria-hidden className="absolute top-7 bottom-0 left-[13px] w-px bg-white/10" />}
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-ink-850 font-mono text-[11px] text-silk">
            {i + 1}
          </span>
          <div className="pt-0.5">
            <p className="text-[15px] font-semibold text-silk">{s.label}</p>
            <div className="mt-1 text-[14.5px] leading-relaxed text-silk-2">{s.body}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The end-of-chapter summary. */
export function Recap({ points }: { points: ReactNode[] }) {
  return (
    <div className="my-6 rounded-xl border border-white/[0.08] bg-ink-900 p-5">
      <ul className="flex flex-col gap-2.5">
        {points.map((p, i) => (
          <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-silk-2">
            <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-emerald-300" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
