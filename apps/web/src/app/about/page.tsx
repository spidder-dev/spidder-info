import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { A } from "@/components/docs/prose";
import { Footer } from "@/components/site/Footer";
import { AboutFacts, Breadcrumbs } from "@/components/site/StructuredData";
import { pageMetadata } from "@/lib/metadata";
import { founder, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: `About: founded by ${founder.name}`,
  description: `${site.name}, the ${site.category}, was founded by ${founder.name} in 2026. Why it was started, the story so far, and where to reach us.`,
  path: "/about",
});

type Step = { when: string; what: ReactNode };

/** What has happened, oldest first. The newest version is read from lib/site.ts, so it stays true. */
const story: Step[] = [
  { when: "July 2026", what: "The idea, over lunch." },
  { when: "July to December 2026", what: "Months of planning how to build it." },
  { when: "10 December 2026", what: <>The first version, 0.1.0, goes on <A href={site.pypi}>PyPI</A>.</> },
  { when: "Now", what: <>Version {site.version}. {site.status}: not ready for production yet. <A href="/changelog">What each version changed</A>.</> },
  { when: "Next", what: <>1.0, the first stable version. <A href="/#roadmap">The roadmap</A>.</> },
];

const join = [
  { label: "Try it", href: "/docs/quick-start" },
  { label: "Join Discord", href: site.discord },
  { label: "Pick a first task", href: `${site.github}/labels/good%20first%20issue` },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-12 scroll-mt-24">
      <h2 className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
      {children}
    </section>
  );
}

function StoryStep({ step }: { step: Step }) {
  return (
    <li className="relative">
      <span aria-hidden className="absolute top-[7px] -left-[29px] size-[9px] rounded-full bg-venom" />
      <p className="text-[14px] font-medium text-silk">{step.when}</p>
      <p className="mt-1 text-[16px] leading-relaxed text-silk-2">{step.what}</p>
    </li>
  );
}

/** How many points the story shows before it folds the rest. */
const SHOWN = 5;

/**
 * The story as a line of points. Past SHOWN of them, the ones in the middle fold
 * behind a button: the first and the newest always show.
 */
function Story({ steps }: { steps: Step[] }) {
  const newest = steps.length > SHOWN ? steps.length - (SHOWN - 1) : 1;
  const folded = steps.slice(1, newest);
  return (
    <ol className="mt-6 flex flex-col gap-6 border-l border-white/10 pl-6">
      {steps.slice(0, 1).map((step) => (
        <StoryStep key={step.when} step={step} />
      ))}
      {folded.length > 0 && (
        <li className="relative">
          <span aria-hidden className="absolute top-[13px] -left-[29px] size-[9px] rounded-full border-2 border-venom bg-ink-950" />
          <details className="group">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-full border border-white/12 bg-ink-900 py-1.5 pr-3 pl-4 text-[14px] text-silk transition-colors select-none hover:border-venom/60 [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Show {folded.length} more</span>
              <span className="hidden group-open:inline">Show less</span>
              <ChevronDown aria-hidden className="size-4 text-venom-bright transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <ol className="mt-6 flex flex-col gap-6">
              {folded.map((step) => (
                <StoryStep key={step.when} step={step} />
              ))}
            </ol>
          </details>
        </li>
      )}
      {steps.slice(newest).map((step) => (
        <StoryStep key={step.when} step={step} />
      ))}
    </ol>
  );
}

/** Who founded spidder and why. What spidder does is the homepage's and the docs' to say. */
export default function AboutPage() {
  return (
    <>
      <AboutFacts />
      <Breadcrumbs path="/about" name="About" />
      <main id="main" tabIndex={-1} className="relative isolate overflow-x-clip pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <p className="eyebrow">About</p>
          <h1 className="mt-3 text-[clamp(1.6rem,3vw,2rem)] leading-tight font-semibold tracking-[-0.03em]">Founded by {founder.name}</h1>

          <div id="founder" className="mt-7 flex scroll-mt-24 flex-col gap-6 rounded-[20px] border border-white/[0.09] bg-ink-900 p-5 sm:flex-row sm:items-center sm:gap-8 sm:p-6">
            <Image
              src={founder.photo}
              alt={`${founder.name}, ${founder.role.toLowerCase()} of ${site.name}`}
              width={460}
              height={460}
              sizes="176px"
              preload
              className="size-36 shrink-0 rounded-2xl object-cover sm:size-44"
            />
            <div>
              {/* A whole sentence, for a search or an AI tool to quote. */}
              <p className="text-[16px] leading-relaxed text-pretty text-silk-2">
                {site.name}, the {site.category}, was founded by <span className="font-semibold whitespace-nowrap text-silk">{founder.name}</span> in 2026.
              </p>
              <ul className="mt-5 flex flex-wrap gap-2.5">
                {founder.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="me noopener noreferrer"
                      className="block rounded-full border border-white/12 px-4 py-1.5 text-[14px] text-silk transition-colors hover:border-white/30"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[15px]">
                <A href={`mailto:${founder.email}`}>{founder.email}</A>
              </p>
            </div>
          </div>

          <Section id="why" title={`Why I started ${site.name}`}>
            <div className="mt-4 flex flex-col gap-4 text-[16px] leading-[1.75] text-pretty text-silk-2">
              <p>
                The idea came to me over lunch, at the office where I was doing my internship. Why do Python developers still have to learn JavaScript
                and move to React to build a web page? Why can&apos;t all of it be in Python?
              </p>
              <p>
                There were already good ways to make a page from Python. What I wanted was a complete frontend, one that teams would take to production
                the way they take React and Next.js.
              </p>
              <p className="text-silk">So I started {site.name}, to make a Python developer&apos;s life easier.</p>
            </div>
          </Section>

          <Section id="name" title={`Why “${site.name}”?`}>
            <p className="mt-4 text-[18px] leading-relaxed text-pretty text-silk">Spiders build webs. Now Python developers can too.</p>
          </Section>

          <Section id="story" title="The story so far">
            <Story steps={story} />
          </Section>

          <Section id="join" title="Build it with us">
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {join.map((step, i) => (
                <li key={step.label}>
                  <a
                    href={step.href}
                    {...(step.href.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className={`block rounded-full border px-5 py-2 text-[15px] transition-colors ${
                      i === 0 ? "border-silk bg-silk font-medium text-ink-950 hover:bg-silk/90" : "border-white/12 text-silk hover:border-white/30"
                    }`}
                  >
                    {step.label}
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </main>
      <Footer />
    </>
  );
}
