import type { MetadataRoute } from "next";
import { readChangelog, releaseHref } from "@/lib/changelog";
import { componentsPagedToc } from "@/lib/components";
import { readyRecipes, recipeHref } from "@/lib/cookbook";
import { docsPagedToc } from "@/lib/docs";
import { examplesPagedToc } from "@/lib/examples";
import { guidesPagedToc } from "@/lib/guides";
import { chapterHref, chapters } from "@/lib/learn";
import { site } from "@/lib/site";

/** /sitemap.xml: every page, for search engines. Made from the same lists the sidebars use. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { releases } = await readChangelog();
  const toc = (groups: { items: { href: string }[] }[]) => groups.flatMap((g) => g.items.map((i) => i.href));
  const paths = [
    "/",
    "/benchmarks",
    ...toc(guidesPagedToc),
    "/docs/learn",
    ...chapters.map((c) => chapterHref(c.slug)),
    ...toc(docsPagedToc),
    ...toc(componentsPagedToc),
    ...toc(examplesPagedToc),
    "/cookbook",
    ...readyRecipes.map((r) => recipeHref(r.id)),
    "/changelog",
    ...releases.map(releaseHref),
  ];
  return [...new Set(paths)].map((path) => ({ url: new URL(path, site.url).toString() }));
}
