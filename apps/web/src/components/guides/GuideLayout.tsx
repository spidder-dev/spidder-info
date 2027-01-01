import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { guideHref, guides, guidesPagedToc, type GuideSlug } from "@/lib/guides";
import { pageMetadata } from "@/lib/metadata";

const guideOf = (slug: GuideSlug) => guides.find((g) => g.slug === slug)!;

/** A guide's title, description and address, from its entry in lib/guides.ts. */
export function guideMetadata(slug: GuideSlug): Metadata {
  const guide = guideOf(slug);
  return pageMetadata({ title: guide.searchTitle, description: guide.summary, path: guideHref(slug) });
}

/** One guide: the answer in a few lines first, then how to do it. */
export function GuideLayout({ slug, answer, children }: { slug: GuideSlug; answer: ReactNode; children: ReactNode }) {
  return (
    <PagedLayout toc={guidesPagedToc} current={guideHref(slug)} eyebrow="Guide" title={guideOf(slug).title}>
      <p className="text-[17.5px] leading-[1.7] text-pretty text-silk">{answer}</p>
      {children}
    </PagedLayout>
  );
}

/** A section of a guide, which people can link to. */
export function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-24">
      <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.025em] text-balance">
        <a href={`#${id}`}>{title}</a>
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Short questions, each with its answer in view: people look for one of them, and find it by its first words. */
export function Questions({ items }: { items: [question: string, answer: ReactNode][] }) {
  return (
    <dl className="mt-4 divide-y divide-white/[0.07] border-y border-white/[0.07]">
      {items.map(([question, answer]) => (
        <div key={question} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <dt className="text-[15.5px] leading-relaxed font-medium text-silk">{question}</dt>
          <dd className="text-[15px] leading-relaxed text-silk-2">{answer}</dd>
        </div>
      ))}
    </dl>
  );
}
