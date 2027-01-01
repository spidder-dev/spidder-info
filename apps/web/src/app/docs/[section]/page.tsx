import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { docsContent, loadDocsData } from "@/components/docs/content";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { docsGroupOf, docsHref, docsPagedToc, docsSections, isDocsContentId, type DocsContentId } from "@/lib/docs";
import { pageMetadata } from "@/lib/metadata";
import { docsTitles } from "@/lib/search-titles";

type Props = { params: Promise<{ section: string }> };

/** Every section but the first, which is /docs itself, and those with a page of their own. */
const paged = docsSections.filter((s) => s.id !== "overview" && isDocsContentId(s.id));

export function generateStaticParams() {
  return paged.map((s) => ({ section: s.id }));
}

function find(id: string) {
  return paged.find((s) => s.id === id)?.id as DocsContentId | undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = find((await params).section);
  if (!id) notFound();
  const { description } = docsSections.find((s) => s.id === id)!;
  return pageMetadata({ title: docsTitles[id] ?? `${docsContent[id].title} · Docs`, description, path: docsHref(id) });
}

export default async function DocsSectionPage({ params }: Props) {
  const id = find((await params).section);
  if (!id) notFound();
  const data = await loadDocsData();
  const section = docsContent[id];

  return (
    <PagedLayout toc={docsPagedToc} current={docsHref(id)} eyebrow={docsGroupOf(id)} title={section.title}>
      {section.body(data)}
    </PagedLayout>
  );
}
