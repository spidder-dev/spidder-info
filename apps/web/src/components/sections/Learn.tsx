import { ArrowUpRight, BookOpen, ChefHat, GraduationCap } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { readyRecipes } from "@/lib/cookbook";
import { allExamples } from "@/lib/examples";
import { chapters } from "@/lib/learn";

const paths = [
  {
    icon: BookOpen,
    title: "Docs",
    body: "Guides that assume Python, not JavaScript. Every concept comes with code you can run.",
    href: "/docs",
    ready: true,
  },
  {
    icon: GraduationCap,
    title: "Course",
    body: `${chapters.length} chapters, from how the DOM updates to forms, timers, loading and sending data, and a shipped app. Each concept explained, then built, live, with ${allExamples.length} practice projects to build on the way.`,
    href: "/docs/learn",
    ready: true,
  },
  {
    icon: ChefHat,
    title: "Cookbook",
    body: `The screens every app needs, ready to copy: signup, login, search, data from a server and more. ${readyRecipes.length} recipes ready, each with its tests.`,
    href: "/cookbook",
    ready: true,
  },
];

export function Learn() {
  return (
    <section className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading eyebrow="Learn" title="If you know Python, you're most of the way there." align="center">
          spidder is made for students and Python developers who want to build for the web without learning a second
          language first. The course, the docs and the cookbook cover everything spidder does today.
        </SectionHeading>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {paths.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <Link
                href={p.href}
                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-900 p-7 transition-colors duration-500 hover:border-venom/40"
              >
                <div
                  aria-hidden
                  className="absolute -top-24 -right-24 size-48 rounded-full bg-venom/0 blur-3xl transition-colors duration-700 group-hover:bg-venom/20"
                />
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-ink-800">
                    <p.icon className="size-[18px] text-venom-bright" />
                  </span>
                  {"ready" in p && p.ready ? (
                    <span className="rounded-full border border-venom/30 bg-venom/10 px-2 py-0.5 text-[11px] text-venom-bright">Read now</span>
                  ) : (
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-silk-3">Being written</span>
                  )}
                </div>
                <h3 className="mt-6 flex items-center gap-1.5 text-[19px] font-semibold tracking-tight">
                  {p.title}
                  <ArrowUpRight className="size-4 text-silk-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-silk" />
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-silk-2">{p.body}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
