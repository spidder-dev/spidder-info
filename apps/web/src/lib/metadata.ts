import type { Metadata } from "next";
import { chapterHref, chapters, type ChapterSlug } from "@/lib/learn";
import { chapterTitles } from "@/lib/search-titles";
import { site } from "@/lib/site";

/**
 * The preview image app/opengraph-image.tsx draws. Next adds it by itself only to pages that set no
 * openGraph of their own, so pageMetadata names it. Keep the size and alt in step with that file.
 */
const previewImage = { url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name}: ${site.tagline}` };

/**
 * A page's title, description and address, for the browser tab, search results and link previews.
 * Every page uses it, so a link shared from any page shows that page, not the homepage.
 *
 * `title` is the page's own part ("Lists and keys · Docs", or one from lib/search-titles.ts); the tab and the preview add " · spidder".
 * `path` is the page's address on the site ("/docs/lists"): its canonical URL and `og:url`.
 */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  const full = `${title} · ${site.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: full, description, url: path, type: "website", siteName: site.name, images: [previewImage] },
    twitter: { card: "summary_large_image", title: full, description, images: [previewImage] },
  };
}

/** A Learn chapter's metadata, from its entry in lib/learn.ts: the title and summary the course shows, or its title in lib/search-titles.ts. */
export function chapterMetadata(slug: ChapterSlug): Metadata {
  const chapter = chapters.find((c) => c.slug === slug)!;
  return pageMetadata({ title: chapterTitles[slug] ?? `${chapter.title} · Learn`, description: chapter.summary, path: chapterHref(slug) });
}

/** Markdown links, inline code and bold, as the data writes them, made plain for a meta tag. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*([^*]*)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** At most `max` characters, cut at a word and marked with an ellipsis, as search results show about 160. */
export function shorten(text: string, max = 160): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}
