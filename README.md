<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/logo-dark.svg">
    <img alt="spidder" src="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/logo-light.svg" width="400">
  </picture>
</p>

<h3 align="center">The website of spidder: web UIs in Python, updated surgically</h3>

<p align="center">
  The landing page, the docs, the Learn tutorial, the components and the examples of
  <a href="https://pypi.org/project/spidder/">spidder</a>, the framework that compiles Python into web UIs.
  Every demo on it is real Python, compiled by the real compiler.
</p>

<p align="center">
  <a href="https://github.com/spidder-dev/spidder-info/actions/workflows/check.yml"><img alt="Checks" src="https://github.com/spidder-dev/spidder-info/actions/workflows/check.yml/badge.svg"></a>
  <a href="https://github.com/spidder-dev/spidder-info/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-0B0B0D"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-0B0B0D?logo=nextdotjs">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0B0B0D?logo=react">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-0B0B0D?logo=tailwindcss">
  <a href="https://pypi.org/project/spidder/"><img alt="spidder on PyPI" src="https://img.shields.io/pypi/v/spidder?color=E40C1C&label=spidder"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#whats-on-the-site">What's on the site</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="#license">License</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/hero-dark.webp">
    <img alt="The spidder landing page: 'Web UIs in Python. Updated surgically.', with pip install spidder and a live counter compiled from Python" src="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/hero-light.webp" width="880">
  </picture>
</p>

## Quick start

You need Node.js 24 and pnpm, which Corepack provides in the version this repository names.

```sh
git clone https://github.com/spidder-dev/spidder-info
cd spidder-info
corepack enable
pnpm install
pnpm dev:web            # the site, at http://localhost:3000
```

That's all most changes need. The waitlist form also needs its API and a database:

```sh
pnpm db:up                                          # Postgres 16 in Docker, on localhost:5435
cp apps/server/.env.example apps/server/.env
pnpm db:migrate                                     # create the tables
pnpm dev                                            # web on :3000, API on :4000
```

The site sends `/api/*` on to the API (`API_ORIGIN`, by default `http://localhost:4000`), so the browser never needs CORS. Without the API, every page still works; only the waitlist form fails, and it says so.

## What's on the site

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/learn-dark.webp">
        <img alt="A chapter of the Learn tutorial, with its list of chapters" src="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/learn-light.webp">
      </picture>
      <br><b>Learn</b>: a tutorial, chapter by chapter, from how a page updates to release builds. <code>/docs/learn</code>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/docs-dark.webp">
        <img alt="The docs, opening on What is spidder?" src="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/docs-light.webp">
      </picture>
      <br><b>Docs</b>: every feature and every rule the compiler enforces, a page at a time. <code>/docs</code>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/components-dark.webp">
        <img alt="The Button component's page, with its live preview and code" src="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/components-light.webp">
      </picture>
      <br><b>Components</b>: each <code>spidder.ui</code> component, running live beside its code. <code>/components</code>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/examples-dark.webp">
        <img alt="The practice projects page, apps grouped by topic" src="https://raw.githubusercontent.com/spidder-dev/spidder-info/main/.github/assets/examples-light.webp">
      </picture>
      <br><b>Practice projects</b>: the course's exercises, apps grouped by topic, each with tasks to do yourself. <code>/docs/learn/practice</code>
    </td>
  </tr>
</table>

The landing page (`/`) and the changelog (`/changelog`) complete it.

## How it works

```
apps/web                  the site: Next.js 16 (App Router), React 19, Tailwind CSS 4, motion, Lenis, Shiki
├── src/app/              the pages, one folder per route
├── src/components/       what the pages are built from: sections/, docs/, learn/, examples/, site/, brand/
├── src/lib/              the order of the docs, the tutorial and the examples, and the facts in site.ts
├── spidder/              the Python behind every live demo
├── public/live/          those demos, compiled (committed, never edited by hand)
└── scripts/              compile-demos.sh, which pnpm demos runs
apps/server               the waitlist API: Express 5, Prisma 7, PostgreSQL 16
```

### The live demos are real

The interactive demos are not mock-ups. They are Python components in `apps/web/spidder/`, compiled by the real compiler, and the page runs the output. On the landing page, a `MutationObserver` counts every DOM change they make, and those are the numbers shown beside them. The compiler error messages in the "Honest errors" section are real too: the files in `apps/web/spidder/errors/` are compiled on purpose, and their output is captured.

The code a page shows is read from these same files at build time, so it can't drift from what runs.

### Regenerating the demos

The compiled files in `apps/web/public/live/` are committed, so building the site needs neither Rust nor the compiler. After changing a demo, or after a compiler change, regenerate them with a checkout of the compiler, [spidder-dev/spidder](https://github.com/spidder-dev/spidder) (private for now):

```sh
SPIDDER_REPO=/path/to/spidder pnpm demos
```

Without `SPIDDER_REPO`, `pnpm demos` looks for the compiler in a folder named `spidder` beside this one, where `git clone` puts it. Build the demos with a committed compiler: point `SPIDDER_REPO` at a clean checkout if the compiler has work in progress.

`pnpm demos` also captures what `spidder build` prints (`public/live/learn/build/`). Its first run downloads Tailwind once, about 100 MB, into `~/.cache/spidder`.

<details>
<summary><b>Where each page's content comes from</b></summary>

<br>

**Practice projects** (`/docs/learn/practice`, once `/examples`, which redirects there) group apps by topic, each putting two or three concepts together, with tasks to practise on. Each chapter ends with the projects it unlocks: those whose last chapter it is.
- Most are written for the site, in `apps/web/spidder/practice/`. `books.py` fetches the JSON in `apps/web/public/practice/`.
- Team and the full apps are the compiler's own `examples/`. `pnpm demos` copies them into `apps/web/spidder/examples/`, so edit them in the compiler's repository, not here. `team.py` fetches `/team.json` and `/team/<id>.json`, so those are copied to `apps/web/public/`.
- `pnpm demos` compiles all of them. The topics, notes and practice tasks are in `apps/web/src/lib/examples.ts`: when you change an app, check its tasks still make sense.

**Components** (`/components/<id>`) show each `spidder.ui` component's preview, live and as code.
- The previews are not kept here. They are developed with the components in [spidder-dev/components](https://github.com/spidder-dev/components), in its `previews/` folder. To change a preview, change it there.
- `pnpm demos` takes them at the commit the compiler's `spidder.ui` was copied from, which the first line of the compiler's built-in copy, `crates/spidder-compiler/library/spidder_ui.py`, names. So the pages show the components as that compiler ships them.
- It rewrites their imports to `from spidder.ui import ...`, compiles them, and puts each source beside its JavaScript in `apps/web/public/live/components/`, where the page reads it. `public/live/components/SOURCE` records the commit.
- Files a preview fetches, such as `people.json`, are copied from that repository's `public/` to `apps/web/public/`.
- To try previews the compiler hasn't taken yet: `COMPONENTS_REPO=/path/to/components pnpm demos`, with a checkout of that repository.
- The two demos of the "Making it yours" page, in `apps/web/spidder/components/`, are the site's own.

**Docs**: the sections, in order, are in `apps/web/src/lib/docs.ts`, and their text in `apps/web/src/components/docs/content.tsx`. Each section is its own page, `/docs/<id>`, and the first is `/docs`. The docs, the examples and the changelog are read a page at a time, with Previous and Next, as the tutorial is. Old links to the single pages (`/docs#state`, `/examples#team`) still land on the right page.

**Changelog** (`/changelog`) shows the compiler's `CHANGELOG.md`, which `pnpm demos` copies to `apps/web/spidder/CHANGELOG.md`. Write releases there, not here. The build fails if the newest release in it is not `site.version` in `apps/web/src/lib/site.ts`, so a release that reaches the changelog also has to reach the rest of the site.

</details>

<details>
<summary><b>Keep the claims true</b></summary>

<br>

Every number on the site comes from the compiler's repository (`README.md` and `docs/PHASE-1.md` to `docs/PHASE-11.md`, measured at the `v0.6.0` tag):

| Claim | Number |
|---|---|
| Compiler tests | 224 |
| Browser checks | 963 |
| Answers matching CPython | 374 of 374 |
| Random list operations in the stress test | 5,200 |
| Injected bugs the tests caught | 105 of 105: 11 in Phase 1, 13 in Phase 2, 10 in Phase 3, 8 in Phase 4, 7 in Phase 5, 10 in Phase 6, 11 in Phase 7, 12 in Phase 8, 6 in Phase 9, 5 in Phase 10, 12 in Phase 11 |

The 1,000-row DOM operation counts come from there too.

Bundle sizes are measured by `pnpm demos` into `apps/web/public/live/learn/release/sizes.json`, and the pages read them from there. Update `apps/web/src/components/sections/Lists.tsx` when those change. The facts used across the site live in `apps/web/src/lib/site.ts`.

`site.github` is `null` while the compiler's repository is private, so no dead link ships; set it at launch. `site.githubOrg` is the organization's public page, linked from the navbar and footer.

</details>

<details>
<summary><b>The brand</b></summary>

<br>

`apps/web/src/components/brand/paths.ts` holds vector paths traced from the spidder logo artwork. `SpiderMark` draws the spider in three variants (`outline` for dark backgrounds, `light` and `dark`), and `Wordmark` the lettering. The logo at the top of this README is drawn from the same paths.

</details>

## Waitlist emails

The form on the home page adds an address to the `waitlist_entries` table. With `RESEND_API_KEY` set (see `.env.prod.example`), the API also:

- adds the address to [Resend](https://resend.com) as a contact, in the segment `RESEND_SEGMENT_ID`;
- sends one welcome email, whose unsubscribe link (`/api/waitlist/unsubscribe`) removes the address from the table and marks the contact unsubscribed. The link opens a page that asks first, because mail scanners open links by themselves. Mail apps' own one-click unsubscribe works too.

Without the key, joining still works and nothing is sent. The code is in `apps/server/src/email.ts`.

**A release email** goes out as a Broadcast in Resend's dashboard, to that segment:

- write it from the release's CHANGELOG section: what changed, and `pip install -U spidder`;
- put `{{{RESEND_UNSUBSCRIBE_URL}}}` in it, so Resend adds an unsubscribe link and honours it.

Contacts who unsubscribe from a Broadcast stay in the table but get no more Broadcasts. Resend's free plan sends 100 single emails a day, so on a day with more sign-ups than that, the later welcome emails fail and are logged. Broadcasts are free up to 1,000 contacts.

## Analytics

Visits are counted with [Umami](https://umami.is), self-hosted beside the site in `docker-compose.prod.yml` (the `analytics` and `analytics-db` services).

- **No cookies, and no personal data is stored,** so there is no consent banner. Browsers that send Do Not Track aren't counted.
- **The tracker comes from spidder.in itself.** The page loads `/stats/script.js` and reports to `/stats/api/send`, and the site forwards both to Umami (`next.config.ts`).
- **The dashboard** listens on `WEB_BIND:ANALYTICS_PORT` for the reverse proxy to publish.
- **The tracker is added only when the site is built with `UMAMI_WEBSITE_ID`** (`.env.prod`). Local runs and forks send nothing.

## Deploying

A merge to main deploys itself. Once the `check` workflow passes for the push, the [deploy workflow](.github/workflows/deploy.yml) connects to the server and runs [`deploy/deploy.sh`](deploy/deploy.sh). The script fast-forwards the server's checkout to main, rebuilds the site and the API with `docker-compose.prod.yml`, and restarts them. The run fails if either doesn't answer afterwards, and its log shows why.

- **Deploy main again** from the Actions tab: deploy → Run workflow.
- **A failed check deploys nothing:** the site keeps running the last version that passed.
- **The key the workflow uses can run only the deploy script.** It sits in the `production` environment, which accepts deployments from main alone.
- **Backups:** the `backup` service dumps both databases every day into `BACKUP_DIR` and keeps 14 days: `spidder_ui-<date>.sql.gz` (the waitlist) and `umami-<date>.sql.gz` (the visit counts). A failed dump is logged and never replaces a good one: see `docker compose logs backup`. To restore one, load it into an empty database: `gunzip -c spidder_ui-<date>.sql.gz | psql -d spidder_ui`.
- **Off-server copies:** the `offsite` service copies those dumps to a Backblaze B2 bucket every 6 hours and keeps them there for 90 days, so losing the server doesn't lose the waitlist. Each file is encrypted with `OFFSITE_PASSPHRASE` before it leaves; the names stay readable. Set the four `OFFSITE_*` values in `.env.prod` to turn it on (see `.env.prod.example`); until then it copies nothing. See `docker compose logs offsite`. Keep a copy of the passphrase away from the server: without it the copies can't be read. To fetch one back, on any machine with [rclone](https://rclone.org/install/):

  ```sh
  export RCLONE_CONFIG_B2_TYPE=b2 RCLONE_CONFIG_B2_ACCOUNT=<key id> RCLONE_CONFIG_B2_KEY=<key>
  export RCLONE_CONFIG_OFFSITE_TYPE=crypt RCLONE_CONFIG_OFFSITE_REMOTE=b2:<bucket>/spidder-info \
    RCLONE_CONFIG_OFFSITE_FILENAME_ENCRYPTION=off RCLONE_CONFIG_OFFSITE_DIRECTORY_NAME_ENCRYPTION=false
  read -rsp 'Passphrase: ' p && export RCLONE_CONFIG_OFFSITE_PASSWORD="$(rclone obscure "$p")"
  rclone ls offsite:                                  # what's there
  rclone copy offsite:spidder_ui-<date>.sql.gz .      # a plain .sql.gz, as above
  ```
- **After changing `deploy/deploy.sh`,** copy it to the server by hand (`install -m 755 deploy/deploy.sh /home/spidder/deploy.sh`). The server runs its own copy, so a deploy never rewrites the script that is running it.

## Contributing

Fixes and improvements are welcome. **Start from an issue, and start work once a maintainer has assigned it to you:** a pull request without an assigned issue is closed without review. The [contributing guide](CONTRIBUTING.md) has the rules, then how the site is put together.

Components are developed in [spidder-dev/components](https://github.com/spidder-dev/components), not here.

## Community

- **Chat with us:** [Discord](https://discord.gg/Gth6aVUfzR), for questions, help and what you're building.
- **Bugs and ideas for the site:** [issues](https://github.com/spidder-dev/spidder-info/issues/new/choose), through the forms there.
- **Questions about spidder:** [Discussions](https://github.com/spidder-dev/components/discussions), in the components' repository.
- **Security problems:** report them privately, as [SECURITY.md](SECURITY.md) explains.
- Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

The code is under the [MIT license](LICENSE).

The spidder name, the spider logo and the spidder wordmark are not covered by it. You may use them to refer to spidder, but not as the name or logo of your own project, product or fork. If you reuse this code, replace them: they are in `apps/web/src/components/brand/`, `apps/web/public/spidder-mark.svg`, `apps/web/src/app/icon.svg`, `apps/web/src/app/opengraph-image.tsx` and `.github/assets/`.
