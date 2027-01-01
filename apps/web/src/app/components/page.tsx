import type { Metadata } from "next";
import { AccentPicker } from "@/components/docs/AccentPicker";
import { componentsIntro } from "@/components/docs/components-content";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { HashRedirect } from "@/components/docs/PagedNav";
import { A, C } from "@/components/docs/prose";
import { componentDocs, componentsAnchors, componentsPagedToc } from "@/lib/components";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Python UI components",
  description:
    "Every spidder.ui component in one place: a live preview, the code to copy, and every prop with its type and default.",
  path: "/components",
});

export default function ComponentsPage() {
  const count = Object.keys(componentDocs).length;
  const newCount = Object.values(componentDocs).filter((d) => d.since).length;
  const section = componentsIntro.overview;

  return (
    <>
      <HashRedirect to={componentsAnchors} />
      <PagedLayout
        toc={componentsPagedToc}
        current="/components"
        eyebrow="Introduction"
        title={section.title}
        hero={
          <>
              <p className="eyebrow">Components</p>
              <h1 className="mt-4 text-[clamp(2.3rem,5.2vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance">
                Ready-made components, in plain Python.
              </h1>
              <p className="mt-5 text-[17px] leading-relaxed text-pretty text-silk-2">
                All {count} components of <C>spidder.ui</C> in one place. Each one has a live preview, the code that made it,
                ready to copy, and every prop with its type and default.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5 text-[12.5px]">
                <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-silk-2">spidder {site.version}</span>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-silk-2">{count} components</span>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-silk-2">Styled with Tailwind</span>
              </div>
              <div className="mt-8">
                <p className="mb-2.5 text-[12.5px] text-silk-3">
                  Pick an accent and every component preview follows it as you move between pages, as <A href="/components/customise">one line in pyproject.toml</A> sets it:
                </p>
                <AccentPicker />
              </div>
          </>
        }
      >
        {section.body(count, newCount)}
      </PagedLayout>
    </>
  );
}
