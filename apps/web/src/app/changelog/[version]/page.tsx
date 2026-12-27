import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Blocks, Kind, Tag } from "@/components/changelog/Blocks";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { changelogToc, readChangelog, releaseHref } from "@/lib/changelog";
import { site } from "@/lib/site";
import { pageMetadata, plainText, shorten } from "@/lib/metadata";

type Props = { params: Promise<{ version: string }> };

export async function generateStaticParams() {
  const { releases } = await readChangelog();
  return releases.map((r) => ({ version: r.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { version } = await params;
  const release = (await readChangelog()).releases.find((r) => r.id === version);
  if (!release) notFound();
  const first = release.summary.find((b) => b.kind === "p");
  const description = first ? shorten(plainText(first.text)) : `What changed in spidder ${release.version}.`;
  return pageMetadata({ title: `${release.version} · Changelog`, description, path: releaseHref(release) });
}

export default async function ReleasePage({ params }: Props) {
  const { version } = await params;
  const { releases } = await readChangelog();
  const release = releases.find((r) => r.id === version);
  if (!release) notFound();
  const unreleased = release.version === "Unreleased";

  return (
    <PagedLayout
      toc={changelogToc(releases)}
      current={releaseHref(release)}
      eyebrow={unreleased ? "Coming next" : "Release"}
      title={
        <>
          {unreleased ? "Unreleased" : <span className="font-mono">{release.version}</span>}
          {unreleased && <Tag>On main, not on PyPI yet</Tag>}
          {release.version === site.version && <Tag accent>Latest</Tag>}
        </>
      }
    >
      {release.summary.length > 0 && (
        <div className="[&_p]:text-[16.5px] [&_p]:text-silk">
          <Blocks blocks={release.summary} />
        </div>
      )}
      {release.sections.map((section, i) => (
        <div key={i}>
          {section.title && <Kind title={section.title} />}
          <Blocks blocks={section.blocks} />
        </div>
      ))}
    </PagedLayout>
  );
}
