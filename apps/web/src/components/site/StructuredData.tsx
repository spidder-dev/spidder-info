import { site, socials } from "@/lib/site";

/** Facts about the page for search engines, as JSON-LD (https://schema.org). Visitors don't see it: state only what the page shows. */
function JsonLd({ data }: { data: object }) {
  // "<" is escaped so that no text in the data can close the script.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

/** The sections a page can be in, by address, outermost first. */
const sections = [
  { path: "/guides", name: "Guides" },
  { path: "/docs", name: "Docs" },
  { path: "/docs/learn", name: "Learn" },
  { path: "/docs/learn/practice", name: "Practice projects" },
  { path: "/components", name: "Components" },
  { path: "/cookbook", name: "Cookbook" },
  { path: "/changelog", name: "Changelog" },
];

/**
 * Where a page is on the site, which search results can show in place of its address: spidder › Components › Table.
 * `name` is what its list of pages calls it. A section's first page goes by the section's name.
 */
export function Breadcrumbs({ path, name }: { path: string; name: string }) {
  const trail = [{ path: "", name: site.name }, ...sections.filter((s) => path.startsWith(`${s.path}/`)), { path, name: sections.find((s) => s.path === path)?.name ?? name }];
  return (
    <JsonLd
      data={{
        "@type": "BreadcrumbList",
        itemListElement: trail.map((step, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: step.name,
          item: `${site.url}${step.path}`,
        })),
      }}
    />
  );
}

/** What spidder is and which accounts are its own, for the homepage: the name is easy to take for a misspelling. */
export function SiteFacts() {
  const organization = `${site.url}/#organization`;
  return (
    <JsonLd
      data={{
        "@graph": [
          {
            "@type": "Organization",
            "@id": organization,
            name: site.name,
            url: site.url,
            logo: `${site.url}/spidder-mark.svg`,
            sameAs: [site.githubOrg, ...socials.map((s) => s.href)],
          },
          {
            "@type": "WebSite",
            "@id": `${site.url}/#website`,
            name: site.name,
            alternateName: `${site.name} ${site.category}`,
            url: site.url,
            description: site.description,
            publisher: { "@id": organization },
          },
          {
            "@type": "SoftwareSourceCode",
            name: site.name,
            description: site.description,
            url: site.url,
            codeRepository: site.github,
            programmingLanguage: "Python",
            license: "https://opensource.org/license/mit",
            sameAs: [site.github, site.pypi],
            author: { "@id": organization },
          },
        ],
      }}
    />
  );
}
