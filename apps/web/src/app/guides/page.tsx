import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { A } from "@/components/docs/prose";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { guideHref, guides, guidesPagedToc } from "@/lib/guides";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Guides: web pages and apps in Python",
  description: "Short answers to what people ask before they build a web app in Python: a frontend for FastAPI, hosting on GitHub Pages, and Python in the browser.",
  path: "/guides",
});

export default function GuidesPage() {
  return (
    <PagedLayout toc={guidesPagedToc} current="/guides" eyebrow="Guides" title="Web pages in Python: where to start">
      <p className="text-[17px] leading-relaxed text-pretty text-silk-2">
        Each guide answers one question, with an app you can try on the page and the other ways to do the same. To learn spidder itself, take{" "}
        <A href="/docs/learn">the course</A>.
      </p>
      <ul className="mt-8 flex flex-col gap-4">
        {guides.map((guide) => (
          <li key={guide.slug}>
            <Link href={guideHref(guide.slug)} className="group block rounded-2xl border border-white/[0.09] p-5 transition-colors hover:border-venom/50 sm:p-6">
              <h2 className="flex items-center justify-between gap-4 text-[19px] font-semibold tracking-[-0.015em] text-silk">
                {guide.title}
                <ArrowRight aria-hidden className="size-4.5 shrink-0 text-venom-bright transition-transform group-hover:translate-x-1" />
              </h2>
              <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-silk-2">{guide.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </PagedLayout>
  );
}
