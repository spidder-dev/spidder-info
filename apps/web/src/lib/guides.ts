/**
 * The guides, in order. Each one answers a question people ask before they know spidder, often in a search engine,
 * and names the other ways to do it. The docs and the course are for people who have already chosen it.
 */
export const guides = [
  {
    slug: "fastapi-frontend",
    /** In the list of guides beside the page. */
    label: "A frontend for FastAPI",
    /** The page's heading. */
    title: "A Python frontend for FastAPI",
    /** In search results: under 50 characters, and unlike every other page's (lib/search-titles.ts). */
    searchTitle: "A Python frontend for FastAPI, no JavaScript",
    summary: "FastAPI gives you an API, not a page. Write the page in Python too, and let FastAPI serve both from one address.",
  },
  {
    slug: "github-pages",
    label: "Python on GitHub Pages",
    title: "Put a Python web app on GitHub Pages",
    searchTitle: "Host a Python web app on GitHub Pages",
    summary: "GitHub Pages can't run Python, but it can serve an app you wrote in Python. What works there, what doesn't, and the one command that puts it online.",
  },
  {
    slug: "python-to-javascript",
    label: "Python to JavaScript",
    title: "Compile Python to JavaScript",
    searchTitle: "Compile Python to JavaScript: five tools",
    summary: "Browsers run JavaScript, not Python. Five ways around that, what each one makes your visitors download, and when to choose it.",
  },
] as const;

export type GuideSlug = (typeof guides)[number]["slug"];

export const guideHref = (slug: GuideSlug) => `/guides/${slug}`;

/** The list beside each guide, in the form PagedLayout takes. */
export const guidesPagedToc = [
  { group: "Guides", items: [{ href: "/guides", label: "All guides" }, ...guides.map((g) => ({ href: guideHref(g.slug), label: g.label }))] },
];
