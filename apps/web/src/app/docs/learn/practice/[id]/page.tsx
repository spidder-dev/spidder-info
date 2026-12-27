import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { ExampleBody } from "@/components/examples/ExampleBody";
import { readDemo } from "@/lib/demos";
import { exampleGroups, examplesPagedToc, practiceHref } from "@/lib/examples";
import { pageMetadata, plainText, shorten } from "@/lib/metadata";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return exampleGroups.flatMap((g) => g.examples.map((e) => ({ id: e.id })));
}

function find(id: string) {
  for (const g of exampleGroups) {
    const example = g.examples.find((e) => e.id === id);
    if (example) return { example, group: g.group };
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = find((await params).id);
  if (!found) notFound();
  const { id, title, summary } = found.example;
  return pageMetadata({ title: `${title} · Practice`, description: shorten(plainText(summary)), path: practiceHref(id) });
}

export default async function PracticeProjectPage({ params }: Props) {
  const found = find((await params).id);
  if (!found) notFound();
  const { example, group } = found;
  const sizes = JSON.parse(await readDemo(`public/live/${example.folder}/sizes.json`)) as Record<string, number>;

  return (
    <PagedLayout toc={examplesPagedToc} current={practiceHref(example.id)} eyebrow={group} title={example.title}>
      <ExampleBody example={example} size={sizes[example.id]} />
    </PagedLayout>
  );
}
