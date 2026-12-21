import type { Metadata } from "next";
import Link from "next/link";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { HashRedirect } from "@/components/docs/PagedNav";
import { A, C, Callout, List, P, Strong } from "@/components/docs/prose";
import { allExamples, exampleGroups, examplesPagedToc, practiceHome, practiceHref } from "@/lib/examples";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Practice projects",
  description:
    "Small spidder apps to practise on, each running live beside its Python, with tasks to do yourself and the chapters that teach it.",
  path: practiceHome,
});

/**
 * Old links to an example on the single page, /examples#team, go to its page now. The server sends /examples here
 * and the browser keeps the #team.
 */
const oldAnchors = Object.fromEntries(allExamples.map((e) => [e.id, practiceHref(e.id)]));

export default function PracticePage() {
  const practiseCount = allExamples.reduce((n, e) => n + e.practise.length, 0);
  return (
    <>
      <HashRedirect to={oldAnchors} />
      <PagedLayout
        toc={examplesPagedToc}
        current={practiceHome}
        eyebrow="Practice projects"
        title="How to use these"
        hero={
          <>
            <p className="eyebrow">
              <Link href="/docs/learn" className="hover:text-silk">
                Learn spidder
              </Link>{" "}
              · Practice
            </p>
            <h1 className="mt-4 text-[clamp(2.3rem,5.2vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance">
              Practice projects: build it, then change it.
            </h1>
            <p className="mt-5 text-[17px] leading-relaxed text-pretty text-silk-2">
              {allExamples.length} apps in {exampleGroups.length} topics, the exercises for the{" "}
              <Link href="/docs/learn" className="text-silk underline decoration-white/25 underline-offset-4 hover:decoration-venom-bright">
                course
              </Link>
              . Each one puts two or three ideas from its chapters together in something you would really build, runs
              live beside its Python, and ends with tasks to do yourself.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5 text-[12.5px]">
              <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-silk-2">spidder {site.version}</span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-silk-2">{allExamples.length} projects</span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-silk-2">{practiseCount} practice tasks</span>
            </div>
          </>
        }
      >
        <P>Each project page has:</P>
        <List>
          <li>
            <Strong>the app, running</Strong>. Click around: the count in its corner is how many times it has written to
            the page, so you can watch one click make one write;
          </li>
          <li>
            <Strong>its Python</Strong>, ready to copy, and <Strong>how it works</Strong>, step by step;
          </li>
          <li>
            <Strong>tasks to practise</Strong>: changes to make yourself, each with a hint;
          </li>
          <li>
            <Strong>the JavaScript it compiles to</Strong>, and how big its release build is.
          </li>
        </List>
        <P>
          Each project names the <A href="/docs/learn">chapters</A> that teach what it uses, and the end of each
          chapter points to the projects it unlocks. Save a project in a file of the same name, run{" "}
          <C>spidder dev</C> with that name, and try its tasks. Change something and save: the page reloads with it.
        </P>
        <P>
          These are for learning: each one practises a few ideas, with tasks that make you use them. When you are
          building a screen for a real app, the <A href="/cookbook">Cookbook</A> has finished ones to copy, each with
          its tests and the mistakes to avoid.
        </P>
        <div className="my-8 flex flex-col gap-8">
          {exampleGroups.map((g, gi) => (
            <section key={g.group}>
              <p className="text-[11px] font-medium tracking-[0.12em] text-silk-3 uppercase">
                {gi + 1}. {g.group}
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-silk-2">{g.intro}</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {g.examples.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={practiceHref(e.id)}
                      className="flex h-full flex-col gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-4 py-3 transition-colors hover:border-venom/40"
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-[14.5px] font-medium text-silk">{e.title}</span>
                        <span className="font-mono text-[11.5px] text-silk-3">{e.id}.py</span>
                      </span>
                      <span className="flex flex-wrap gap-1.5">
                        {e.concepts.map((c) => (
                          <span key={c} className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-silk-3">
                            {c}
                          </span>
                        ))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <Callout kind="note" title="Compiled by the real compiler">
          Most of these apps were written for this site. Team and the full apps are the <C>examples/</C> folder of the
          spidder repository. All of them are compiled by the real compiler when the site is built, so the page runs exactly the
          code it shows.
        </Callout>
      </PagedLayout>
    </>
  );
}
