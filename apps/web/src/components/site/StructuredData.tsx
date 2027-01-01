import { founder, site, socials } from "@/lib/site";

/** Facts about the page for search engines, as JSON-LD (https://schema.org). Visitors don't see it: state only what the page shows. */
function JsonLd({ data }: { data: object }) {
  // "<" is escaped so that no text in the data can close the script.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

/** The sections a page can be in, by address, outermost first. */
const sections = [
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

const organization = `${site.url}/#organization`;
const person = `${site.url}/about#founder`;

/** spidder, as the project and its accounts, and who founded it. Both pages that say so give the same facts. */
const whoMakesIt = [
  {
    "@type": "Organization",
    "@id": organization,
    name: site.name,
    url: site.url,
    logo: `${site.url}/spidder-mark.svg`,
    founder: { "@id": person },
    sameAs: [site.githubOrg, ...socials.map((s) => s.href)],
  },
  {
    "@type": "Person",
    "@id": person,
    name: founder.name,
    jobTitle: `${founder.role} of ${site.name}`,
    image: `${site.url}${founder.photo}`,
    url: `${site.url}/about`,
    worksFor: { "@id": organization },
    sameAs: founder.links.map((l) => l.href),
  },
];

/** Who founded spidder, for the About page. */
export function AboutFacts() {
  return (
    <JsonLd
      data={{
        "@graph": [
          { "@type": "AboutPage", "@id": `${site.url}/about`, url: `${site.url}/about`, name: `About ${site.name}`, about: { "@id": organization }, mainEntity: { "@id": person } },
          ...whoMakesIt,
        ],
      }}
    />
  );
}

/** What spidder is, who founded it and which accounts are its own, for the homepage: the name is easy to take for a misspelling. */
export function SiteFacts() {
  return (
    <JsonLd
      data={{
        "@graph": [
          ...whoMakesIt,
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
            author: [{ "@id": organization }, { "@id": person }],
          },
        ],
      }}
    />
  );
}
