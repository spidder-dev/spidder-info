import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { docsAnchors, docsContent, loadDocsData } from "@/components/docs/content";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { HashRedirect } from "@/components/docs/PagedNav";
import { docsGroupOf, docsPagedToc } from "@/lib/docs";
import { docsTitles } from "@/lib/search-titles";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: docsTitles.overview!,
  description: "Learn spidder: build web interfaces in plain Python, compiled ahead of time to surgical DOM updates.",
  path: "/docs",
});

export default async function DocsPage() {
  const data = await loadDocsData();
  const section = docsContent.overview;

  return (
    <>
      <HashRedirect to={docsAnchors} />
      <PagedLayout
        toc={docsPagedToc}
        current="/docs"
        eyebrow={docsGroupOf("overview")}
        title={section.title}
        hero={
          <>
            <p className="eyebrow">Documentation</p>
            <h1 className="mt-4 text-[clamp(2.3rem,5.2vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance">
              Build for the web in the Python you already know.
            </h1>
            <p className="mt-5 text-[17px] leading-relaxed text-pretty text-silk-2">
              Everything spidder does today: what it is, how to compile your first component, a guide to each feature,
              and a reference for every rule the compiler enforces.
            </p>
            <Link
              href="/docs/learn"
              className="mt-7 flex items-center justify-between gap-4 rounded-xl border border-venom/30 bg-venom/[0.06] px-4 py-3 text-[14px] text-silk-2 transition-colors hover:border-venom/60"
            >
              <span>
                <span className="font-medium text-silk">New to spidder?</span> The tutorial teaches every concept step
                by step, with live examples.
              </span>
              <ArrowRight className="size-4 shrink-0 text-venom-bright" />
            </Link>
            <div className="mt-6 flex flex-wrap items-center gap-2.5 text-[12.5px]">
              <span className="rounded-full bg-venom/15 px-2.5 py-1 font-medium text-venom-bright">{site.status}</span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-silk-2">spidder {site.version}</span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-silk-2">Covers Phases 0 to 10</span>
            </div>
          </>
        }
      >
        {section.body(data)}
      </PagedLayout>
    </>
  );
}
