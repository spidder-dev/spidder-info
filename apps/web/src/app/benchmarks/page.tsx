import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import type { ComponentProps, ReactNode } from "react";
import { Bars } from "@/components/benchmarks/Bars";
import { A, C, List, P, Strong, Table } from "@/components/docs/prose";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/StructuredData";
import { show } from "@/lib/benchmark-format";
import { benchmark, frameworks, isSpidder, result, sentence, type Framework, type Stat } from "@/lib/benchmarks";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Benchmarks: spidder, Streamlit, Reflex, Dash and more",
  description:
    "One small app written in nine Python web frameworks and measured the same way: how fast it opens on a phone, what it downloads, how fast it searches, and where the others do better than spidder.",
  path: "/benchmarks",
});

const day = new Date(`${benchmark.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A middle value, with the quickest and slowest run under it. */
function Runs({ stat }: { stat: Stat }) {
  return (
    <span className="block whitespace-nowrap text-silk tabular-nums">
      {show(stat.mid, "ms")}
      {stat.low != null && (
        <span className="block text-[12px] text-silk-2">
          {show(stat.low, "ms")} – {show(stat.high, "ms")}
        </span>
      )}
    </span>
  );
}

/** A table that is wider than the text around it on a computer, so that its last column isn't cut off. */
const WideTable = ({ head, rows }: ComponentProps<typeof Table>) => (
  <div className="xl:-mx-24">
    <Table head={head.map((h, i) => <span key={i} className="text-silk-2">{h}</span>)} rows={rows} />
  </div>
);

const name = (f: Framework) => <span className={isSpidder(f) ? "font-semibold whitespace-nowrap text-silk" : "whitespace-nowrap"}>{f.name}</span>;

/** How many runs of each framework stopped on a wrong answer. They are left out of the middle values. */
const failed = frameworks
  .map((f) => ({
    name: f.name,
    runs: [f.main.desktop, f.main.phone, f.big.desktop, f.big.phone, f.table.desktop, f.table.phone, f.far.far]
      .flatMap((load) => [load.usable, load.search])
      .reduce((sum, s) => sum + (s.failed ?? 0), 0),
  }))
  .filter((f) => f.runs > 0);

/** Graphs under one heading, two beside each other where there is room. */
function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-16 scroll-mt-24">
      <h2 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight font-semibold tracking-[-0.03em] text-balance">
        <a href={`#${id}`}>{title}</a>
      </h2>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">{children}</div>
    </section>
  );
}

/** The part to read, folded until it is asked for. */
function Fold({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <details id={id} className="group scroll-mt-24 border-b border-white/10">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[18px] font-semibold tracking-[-0.015em] [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden className="size-5 shrink-0 text-silk-2 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mx-auto max-w-4xl pb-10">{children}</div>
    </details>
  );
}

export default function BenchmarksPage() {
  return (
    <>
      <Breadcrumbs path="/benchmarks" name="Benchmarks" />
      <main id="main" tabIndex={-1} className="relative isolate overflow-x-clip pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <header>
            <p className="eyebrow">Benchmarks</p>
            <h1 className="mt-4 text-[clamp(2.1rem,5vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance">Same app. Nine frameworks.</h1>
            <p className="mt-4 text-[17px] leading-relaxed text-pretty text-silk-2">
              Less is better in every graph. We make spidder, so check us: <A href={site.benchmarkRepo}>every app and every run is open</A>.
            </p>
          </header>

          <Group id="phone" title="On a phone">
            <Bars title="Ready" about="200 people, slow 4G" unit="ms" of={(f) => f.main.phone.usable} />
            <Bars title="Download" about="The page and its code" unit="bytes" of={(f) => f.main.bytes} />
            <Bars title="Ready with 5,000 people" about="Slow 4G" unit="ms" of={(f) => f.big.phone.usable} />
            <Bars title="Ready with a table of 1,000 rows" about="Slow 4G" unit="ms" of={(f) => f.table.phone.usable} />
          </Group>

          <Group id="computer" title="On a computer">
            <Bars title="Ready" about="200 people, server on the same machine" unit="ms" of={(f) => f.main.desktop.usable} />
            <Bars title="Search, far away" about="Server 300 ms away, India to the US" unit="ms" of={(f) => f.far.far.search} />
          </Group>

          <Group id="developer" title="For you, the developer">
            <Bars title="Install" about="Everything it puts on your disk" unit="mb" of={(f) => f.footprint.install_mb + (f.footprint.project_mb ?? 0)} />
            <Bars title="Save to screen" about="From saving your file to seeing it" unit="ms" of={(f) => f.save} />
            <Bars title="Server memory" about="What your app's server holds" unit="mb" zero="No server" of={(f) => (f.id === "spidder" ? 0 : f.main.idle_mb)} />
            <Bars title="Packages" about="What comes with it" unit="count" of={(f) => f.footprint.packages} />
          </Group>

          <Group id="others" title="Where others do better">
            <Bars title="Search on a server, from a phone" about="200 people, slow 4G" unit="ms" of={(f) => (f.id === "spidder" ? null : f.main.phone.search)} />
            <Bars title="First thing to look at" about="5,000 people on a phone, before you can search" unit="ms" of={(f) => f.big.phone.content} />
            <Bars title="Server work for one search" about="Processor time" unit="ms" of={(f) => (f.id === "spidder" ? null : f.main.cpu_ms_per_search)} />
            <Bars title="Lines of code" about="The whole app, without its data" unit="count" of={(f) => f.footprint.app_lines} />
            <div className="grid gap-x-10 gap-y-4 rounded-[20px] border border-white/[0.09] p-5 text-[15px] leading-relaxed text-silk-2 sm:p-6 lg:col-span-2 lg:grid-cols-2">
              <p>
                <Strong>Python packages next to the page.</Strong> With a server framework, a button can use pandas directly. With spidder, that code
                goes behind an API.
              </p>
              <p>
                <Strong>Years of use.</Strong> spidder is {site.status.toLowerCase()}. Most of the others have been in real products for years.
              </p>
            </div>
          </Group>

          <div className="mt-20 border-t border-white/10">
            <Fold id="numbers" title="Every number">
              <P>
                The middle of five runs for the 200-person app and of three for the rest, with the quickest and the slowest run under it.
                &quot;Ready&quot; is the first search that gives the right answer. &quot;Seen&quot; is when the list is on the screen.
              </P>

              <h3 className="mt-10 text-[17px] font-semibold">200 people</h3>
              <WideTable
                head={["", "Download", "Ready, phone", "Search, phone", "Ready, computer", "Search, computer"]}
                rows={frameworks.map((f) => [
                  name(f),
                  <span key="b" className="whitespace-nowrap tabular-nums">{show(f.main.bytes.mid, "bytes")}</span>,
                  <Runs key="pu" stat={f.main.phone.usable} />,
                  <Runs key="ps" stat={f.main.phone.search} />,
                  <Runs key="du" stat={f.main.desktop.usable} />,
                  <Runs key="ds" stat={f.main.desktop.search} />,
                ])}
              />

              <h3 className="mt-10 text-[17px] font-semibold">5,000 people</h3>
              <WideTable
                head={["", "Download", "Seen, phone", "Ready, phone", "Search, phone", "Ready, computer"]}
                rows={frameworks.map((f) => [
                  name(f),
                  <span key="b" className="whitespace-nowrap tabular-nums">{show(f.big.bytes.mid, "bytes")}</span>,
                  <Runs key="pc" stat={f.big.phone.content} />,
                  <Runs key="pu" stat={f.big.phone.usable} />,
                  <Runs key="ps" stat={f.big.phone.search} />,
                  <Runs key="du" stat={f.big.desktop.usable} />,
                ])}
              />

              <h3 className="mt-10 text-[17px] font-semibold">A table of 1,000 rows</h3>
              <P className="!my-2">
                With each framework&apos;s own table component. FastHTML has none, so its app writes an HTML table. The tables of Shiny, Reflex
                and spidder + FastAPI wait a quarter of a second or more after the last key before they ask the server.
              </P>
              <WideTable
                head={["", "Download", "Ready, phone", "Search, phone", "Ready, computer", "Search, computer"]}
                rows={frameworks.map((f) => [
                  name(f),
                  <span key="b" className="whitespace-nowrap tabular-nums">{show(f.table.bytes.mid, "bytes")}</span>,
                  <Runs key="pu" stat={f.table.phone.usable} />,
                  <Runs key="ps" stat={f.table.phone.search} />,
                  <Runs key="du" stat={f.table.desktop.usable} />,
                  <Runs key="ds" stat={f.table.desktop.search} />,
                ])}
              />

              <h3 className="mt-10 text-[17px] font-semibold">Far from the server, and on the server</h3>
              <P className="!my-2">
                Far is a good connection to a server 300 ms away. The server&apos;s work is for the 200-person app; spidder alone and Pyodide are
                plain files, so their server does none.
              </P>
              <WideTable
                head={["", "Ready, far away", "Search, far away", "CPU per search", "Memory per open page"]}
                rows={frameworks.map((f) => [
                  name(f),
                  <Runs key="fu" stat={f.far.far.usable} />,
                  <Runs key="fs" stat={f.far.far.search} />,
                  <span key="c" className="whitespace-nowrap tabular-nums">{f.main.cpu_ms_per_search.toFixed(1)} ms</span>,
                  <span key="m" className="whitespace-nowrap tabular-nums">{f.main.mb_per_user.toFixed(2)} MB</span>,
                ])}
              />

              <h3 className="mt-10 text-[17px] font-semibold">The rest</h3>
              <WideTable
                head={["", "Version", "Installs", "Save to screen", "Lines of code", "People in the HTML", "Accessibility faults"]}
                rows={frameworks.map((f) => [
                  name(f),
                  <span key="v" className="whitespace-nowrap">{f.version}</span>,
                  <span key="i" className="whitespace-nowrap tabular-nums">
                    {f.footprint.install_mb.toFixed(0)} MB{f.footprint.project_mb ? ` + ${f.footprint.project_mb.toFixed(0)} MB per project` : ""}
                  </span>,
                  f.save ? <Runs key="r" stat={f.save} /> : "–",
                  f.footprint.app_lines,
                  f.seo ? "Yes" : "No",
                  f.a11y.rules === 0 ? "None" : `${f.a11y.rules} (${f.a11y.ids.join(", ")})`,
                ])}
              />
              <P>
                &quot;People in the HTML&quot; says if search engines and link previews can read the list without running JavaScript. The rule{" "}
                <C>html-has-lang</C> (the page doesn&apos;t say its language) is one setting away in each framework that fails it.
              </P>
            </Fold>

            <Fold id="method" title="How we measured">
              <List>
                <li>
                  <Strong>The app</Strong> is a team directory: a list of people, a search box and a count, written in each framework the way its
                  own docs show, in its newest version. &quot;Ready&quot; is the first search that gives the right answer.
                </li>
                <li>
                  <Strong>spidder and spidder + FastAPI.</Strong> The first keeps the people in the page and searches there. The second leaves them on a
                  server and asks it at every search, as the other frameworks do: that is the fair pair for them.
                </li>
                <li>
                  <Strong>No server.</Strong> spidder&apos;s built page is plain files, which any file host serves. In the test that was Python&apos;s own
                  file server, {show(result("spidder").main.idle_mb, "mb")}, and it is no part of the app. An app that needs a server uses what spidder +
                  FastAPI does.
                </li>
                <li>
                  <Strong>Save to screen</Strong> is the middle of ten saves in each framework&apos;s own development mode, with its default settings, on
                  one machine. For Streamlit, &quot;run on save&quot; is switched on.
                </li>
                <li>
                  <Strong>The phone</Strong> is Chrome with its processor slowed 4 times, on slow 4G (1.6 Mbps, 150 ms). It is not a real phone.
                </li>
                <li>
                  <Strong>The machine:</Strong> {benchmark.machine.cpus} processors ({benchmark.machine.cpu}), {benchmark.machine.ram_gb} GB of memory,{" "}
                  {benchmark.machine.os}, {benchmark.browser.replace(/ for Testing/, "")}. The browser and the server share it.
                </li>
                <li>
                  <Strong>The same road for everyone.</Strong> Every app sits behind the same nginx with compression on. The slow networks slow
                  WebSockets too, which Chrome&apos;s own setting doesn&apos;t.
                </li>
                <li>
                  <Strong>Each framework&apos;s own way.</Strong> Streamlit and Gradio search when you press Enter, so the test presses it. Shiny and
                  Reflex wait 250 and 300 ms after the last key by default, and that is in their search times.
                </li>
                <li>
                  <Strong>Runs that went wrong.</Strong>{" "}
                  {failed.length === 0
                    ? "A run that stops on a wrong answer counts as failed. None did."
                    : `A run that stops on a wrong answer counts as failed and is left out of the middle value. That happened to ${sentence(failed.map((f) => `${f.name} (${f.runs} runs)`))}, and to no other framework.`}
                </li>
                <li>
                  <Strong>Twice.</Strong> We ran the 200-person test again in the opposite order. On the phone, no framework&apos;s ready time moved by more
                  than {benchmark.second_pass.phone_ready_moved_pct}%{benchmark.second_pass.same_order && ", and the ranking stayed the same"}. This page shows the first pass.
                </li>
                <li>
                  <Strong>Left out:</Strong> marimo, Voilà and trame, which are notebooks and 3D viewers, and Flet, which paints its page on a canvas:
                  the test finds no text or box in it.
                </li>
                <li>
                  <Strong>Pyodide</Strong> is not a framework. It is Python itself in the browser, the least that any tool of that kind has to load.
                </li>
              </List>
            </Fold>

            <Fold id="limits" title="What this doesn't show">
              <List>
                <li>One small app. A big one, with sign-in, a database and many pages, can turn out differently.</li>
                <li>One machine and one browser. Your times will differ; look at the distances between them.</li>
                <li>
                  HTTP/1.1 without encryption. With HTTPS and HTTP/2, as most sites have today, apps that load many files and spidder + FastAPI&apos;s
                  search should gain. We haven&apos;t measured that.
                </li>
                <li>How nice each one is to work with. Only you can test that.</li>
              </List>
            </Fold>
          </div>

          <p className="mt-8 text-[15px] text-silk-2">
            Measured on {day}. <A href="/benchmarks/runs.json">Every run as one file</A>.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
