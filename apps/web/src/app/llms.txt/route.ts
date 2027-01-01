import { componentDocs, componentsHref, componentsToc, introDescriptions } from "@/lib/components";
import { readyRecipes, recipeHref } from "@/lib/cookbook";
import { docsHref, docsToc } from "@/lib/docs";
import { allExamples, practiceHref } from "@/lib/examples";
import { guideHref, guides } from "@/lib/guides";
import { chapterHref, chapters } from "@/lib/learn";
import { plainText } from "@/lib/metadata";
import { site } from "@/lib/site";

/**
 * /llms.txt: a map of the site for AI tools, in the form llmstxt.org describes. Made by the build from the lists the
 * sidebars and the sitemap use, so a page added there is here too. Don't write one by hand.
 */
export function GET() {
  const link = (label: string, href: string, about: string) => `- [${label}](${new URL(href, site.url)}): ${plainText(about)}`;
  const readme = `${site.github.replace("github.com", "raw.githubusercontent.com")}/v${site.version}/README.md`;

  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `These pages are about spidder ${site.version}, the version on PyPI. Install it with \`${site.install}\`, and start with \`spidder new myapp\`.`,
    "",
    "Before you write spidder:",
    "",
    "- A component's body runs once. Nothing re-runs: each value updates only the places that show it.",
    "- Change state only through its setter, with a new value: `set_names(names + [name])`, never `names.append(name)`.",
    "- `on_input` and `on_change` give the new value itself, not an event.",
    "- `spidder check` finds the errors, one per component at a time: run it until there are none. `spidder test` runs an app's tests.",
    "",
    "## Everything in one file",
    "",
    link(`The README of ${site.version}`, readme, "The whole reference as one Markdown file, with an example of each feature."),
    ...docsToc.flatMap((group) => ["", `## Docs: ${group.group}`, "", ...group.items.map((i) => link(i.label, docsHref(i.id), i.description))]),
    "",
    "## Components",
    "",
    ...componentsToc.flatMap((group) =>
      group.items
        .filter((i) => i.id !== "overview")
        .map((i) => link(i.label, componentsHref(i.id), componentDocs[i.id]?.summary ?? introDescriptions[i.id])),
    ),
    "",
    "## Cookbook: whole apps, with their tests",
    "",
    ...readyRecipes.map((r) => link(r.title, recipeHref(r.id), r.summary)),
    "",
    "## Guides: spidder and the other ways to do it",
    "",
    ...guides.map((g) => link(g.title, guideHref(g.slug), g.summary)),
    "",
    "## Optional",
    "",
    ...chapters.map((c) => link(`Learn: ${c.title}`, chapterHref(c.slug), c.summary)),
    ...allExamples.map((e) => link(`Practice: ${e.title}`, practiceHref(e.id), e.summary)),
    link("Benchmarks", "/benchmarks", "One app in nine Python web frameworks, measured the same way, with where the others do better than spidder."),
    link("Changelog", "/changelog", "What each version changed."),
  ];
  return new Response(`${lines.join("\n")}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
