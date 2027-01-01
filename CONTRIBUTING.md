# Contributing to the spidder website

Thanks for wanting to help. This repository is spidder's website: the landing page, the docs, the Learn tutorial, the components pages, the examples and the changelog. This guide has two parts: **the rules**, which say how work is picked up and reviewed, and **the technical guide**, which explains how the site is put together. Read the rules first: a pull request that doesn't follow them is closed without review, however good the change is.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Is this the right repository?

| You want to change | Where |
|---|---|
| A page, the docs, the tutorial, an example's notes or tasks | Here |
| A component (`Button`, `Table` …) or its preview | [spidder-dev/components](https://github.com/spidder-dev/components) |
| The compiler, or `CHANGELOG.md` | The compiler's repository is private for now. Report compiler bugs here, and a maintainer passes them on. |

## The rules

These exist so that no one spends a weekend on work that can't be merged, and so two people never do the same thing.

1. **Every change starts with an issue.** Search the [open and closed issues](https://github.com/spidder-dev/spidder-info/issues?q=is%3Aissue) first. If there's none, open one with the right form.
2. **Wait to be assigned.** Comment on the issue that you'd like to work on it, and say in a few lines how you'd go about it. Start once a maintainer has assigned the issue to you, not before.
3. **Pull requests need an assigned issue.** A pull request must close an issue assigned to its author, with `Closes #123` in its description. One without that is closed without review. An automatic check, `assigned`, enforces this. The only exception is a typo or a broken link.
4. **One issue at a time.** Hold one assigned issue at a time. Ask for the next once your pull request is merged or closed.
5. **Show progress within 7 days.** Within a week of being assigned, open a draft pull request or post an update on the issue. Otherwise a maintainer may unassign you and offer the issue to someone else. Need longer? Say so on the issue.
6. **One issue per pull request, and nothing else in it.** No unrelated fixes, renames, reformatting or dependency updates.
7. **Ready means ready.** Before you ask for review, the checks below pass and the pull request's checklist is done. Until then, keep it a draft.
8. **Design is decided on the issue.** New pages, new sections, new dependencies and changes to the look are agreed on the issue before any code. The maintainers have the final say.
9. **Be patient with reviews.** Maintainers review as soon as they can. If a week passes with no reply, one polite reminder on the pull request is fine.

Issues labelled [`good first issue`](https://github.com/spidder-dev/spidder-info/labels/good%20first%20issue) are small and well described, and [`help wanted`](https://github.com/spidder-dev/spidder-info/labels/help%20wanted) marks issues the maintainers would like someone to take. New issues start as `needs triage` until a maintainer has looked at them; don't ask to be assigned before then.

The maintainers are listed in [CODEOWNERS](.github/CODEOWNERS). Security problems are reported privately, as [SECURITY.md](SECURITY.md) explains.

# The technical guide

## Set up

You need Node.js 24 and pnpm, which Corepack provides in the version this repository names:

```sh
git clone https://github.com/spidder-dev/spidder-info
cd spidder-info
corepack enable
pnpm install
pnpm dev:web                        # the site, at http://localhost:3000
```

That is all most changes need. The waitlist form also needs the API and its database; the [README](README.md#quick-start) explains how to run them.

## Where things are

| Path | What it is |
|---|---|
| `apps/web/src/app/` | The pages, one folder per route: `docs/`, `docs/learn/`, `components/`, `examples/`, `changelog/` |
| `apps/web/src/components/` | What the pages are built from: `sections/` (the landing page), `docs/`, `learn/`, `examples/`, `site/` (nav, footer), `brand/` (logo) |
| `apps/web/src/components/docs/content.tsx` | The text of the docs |
| `apps/web/src/lib/` | The order of the docs (`docs.ts`), the tutorial (`learn.ts`) and the examples' notes and tasks (`examples.ts`), and the facts used across the site (`site.ts`) |
| `apps/web/src/lib/guides.ts` | The list of guides, with their titles in search results. Each one is a page in `src/app/guides/` |
| `apps/web/spidder/` | The Python behind every live demo |
| `apps/web/public/live/` | Those demos compiled. Never edit them by hand. |
| `apps/server/` | The waitlist API: Express, Prisma and PostgreSQL |

## The rules every change follows

1. **Claims stay true.** Every number on the site (tests, checks, bundle sizes, DOM writes) comes from a measurement in the compiler's repository or from `pnpm demos`. Don't change one without saying in the pull request where the new number comes from. Don't add a claim that nothing measures.
2. **Code on the site is real.** A live demo's code is read from its file in `apps/web/spidder/`, which the real compiler compiles, so never copy it into a page. A short snippet written into the docs must be spidder the compiler accepts: compile it before you commit it, and say in the pull request that you did.
3. **Compiled demos are regenerated, not edited.** Changing a file in `apps/web/spidder/` means compiling it again with `pnpm demos`, which needs a checkout of the compiler. While the compiler's repository is private, say in your pull request which demos need regenerating, and a maintainer does it.
4. **It works for everyone.** Pages work with the keyboard, have real headings and link text, keep text readable in light and dark, and respect reduced motion.
5. **No new dependency without agreement.** Ask on the issue first.

## Checks

Run what CI runs before you ask for review:

```sh
pnpm --filter web lint
pnpm --filter web build
DATABASE_URL=postgresql://spidder:spidder@localhost:5435/spidder_ui pnpm --filter server build
```

The server build only generates the database client and type-checks; it doesn't need the database running.

The lint fails on any warning. The compiled demos in `apps/web/public/live/` are left out of it, since they're the compiler's output.

CI also checks that the migrations in `apps/server/prisma/migrations/` build exactly the database `schema.prisma` describes. If you change the schema, run `pnpm db:migrate` and commit the migration it writes.

## Pull requests

Once the issue is assigned to you:

1. Make a branch, named after the issue: `git switch -c 42-docs-typo-in-lists`.
2. Make the change, and run the checks.
3. Open a pull request with `Closes #42` in its description. Add screenshots if a page looks different: before and after, in light and dark.

Keep commit messages short and in the imperative, as the history does: "Fix the list chapter's example", not "fixed".

## License

By contributing, you agree that your work is released under this repository's [MIT license](LICENSE). The spidder name and logo are not covered by it; see the [README](README.md#license).
