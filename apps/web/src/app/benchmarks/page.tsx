import type { Metadata } from "next";
import type { ComponentProps, ReactNode } from "react";
import { MeasureChart, type ChartMeasure } from "@/components/benchmarks/MeasureChart";
import { A, C, List, P, Strong, Table } from "@/components/docs/prose";
import { Footer } from "@/components/site/Footer";
import { benchmark, frameworks, isSpidder, measures, others, result, show, type Framework, type Stat } from "@/lib/benchmarks";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Benchmarks: spidder, Streamlit, Reflex, Dash and more",
  description:
    "One small app written in nine Python web frameworks and measured the same way: how fast it opens on a phone, what it downloads, how fast it searches, and where the others do better than spidder.",
  path: "/benchmarks",
});

const day = new Date(`${benchmark.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Pyodide is in the tables but not in the chart: its bar would be so long that the others' would vanish beside it. */
const chart: ChartMeasure[] = measures.map(({ id, label, unit, about, of }) => ({
  id,
  label,
  unit,
  about,
  rows: frameworks
    .filter((f) => f.id !== "pyodide")
    .map((f) => ({ id: f.id, name: f.name, ours: isSpidder(f), ...of(f) }))
    .sort((a, b) => (a.mid ?? Infinity) - (b.mid ?? Infinity)),
}));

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
  <div className="lg:-mx-16">
    <Table head={head.map((h, i) => <span key={i} className="text-silk-2">{h}</span>)} rows={rows} />
  </div>
);

const name = (f: Framework) => <span className={isSpidder(f) ? "font-semibold whitespace-nowrap text-silk" : "whitespace-nowrap"}>{f.name}</span>;

const spidder = result("spidder");
const bridge = result("spidder-api");

/** "Dash (268 ms), Panel (276 ms) and Shiny (456 ms)": the frameworks that beat one of spidder's results, the quickest first. */
function better(of: (f: Framework) => Stat, than: Framework): string {
  const limit = of(than).mid ?? 0;
  return sentence(
    others
      .filter((f) => (of(f).mid ?? Infinity) < limit)
      .sort((a, b) => (of(a).mid ?? 0) - (of(b).mid ?? 0))
      .map((f) => `${f.name} (${show(of(f).mid, "ms")})`),
  );
}

const sentence = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`);

/** How many runs of each framework stopped on a wrong answer. They are left out of the middle values. */
const failed = frameworks
  .map((f) => ({
    name: f.name,
    runs: [f.main.desktop, f.main.phone, f.big.desktop, f.big.phone, f.table.desktop, f.table.phone, f.far.far]
      .flatMap((load) => [load.usable, load.search])
      .reduce((sum, s) => sum + (s.failed ?? 0), 0),
  }))
  .filter((f) => f.runs > 0);

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-20 scroll-mt-24">
      <h2 className="text-[clamp(1.6rem,3vw,2.1rem)] leading-tight font-semibold tracking-[-0.03em] text-balance">
        <a href={`#${id}`}>{title}</a>
      </h2>
      {children}
    </section>
  );
}

export default function BenchmarksPage() {
  return (
    <>
      <main id="main" tabIndex={-1} className="relative isolate overflow-x-clip pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <header>
            <p className="eyebrow">Benchmarks</p>
            <h1 className="mt-4 text-[clamp(2.1rem,5vw,3.25rem)] leading-[1.06] font-semibold tracking-[-0.04em] text-balance">One app, nine Python web frameworks</h1>
            <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-pretty text-silk-2">
              A team directory: 200 people, a search box and a count. We wrote it in each framework the way its own docs show, and
              measured them all the same way, on the same machine.
            </p>
          </header>

          <aside className="mt-8 rounded-2xl border border-white/10 bg-white/[0.025] px-5 py-4 text-[15px] leading-relaxed text-silk-2">
            <p>
              <Strong>We make spidder, so check our work.</Strong> <A href={site.benchmarkRepo}>Every app, the test itself and every run</A> are
              open. If an app isn&apos;t written the way its framework recommends, open an issue: we&apos;ll run it again and publish the
              change. And spidder doesn&apos;t win everything: <A href="#others">see where the others do better</A>.
            </p>
          </aside>

          <div className="mt-10">
            <MeasureChart measures={chart} />
            <p className="mt-4 text-[13.5px] leading-relaxed text-pretty text-silk-2">
              <span className="font-medium text-silk">spidder</span> keeps the 200 people in the page and searches there.{" "}
              <span className="font-medium text-silk">spidder + FastAPI</span> leaves them on a server and asks it at every search, as the other
              frameworks do: that is the fair pair for them. Measured on {day}, with the newest version of each.
            </p>
          </div>

          <Section id="others" title="Where the others do better">
            <List>
              <li>
                <Strong>Searching on a server, from a phone.</Strong> With 200 people, spidder + FastAPI takes{" "}
                {show(bridge.main.phone.search.mid, "ms")}. Quicker: {better((f) => f.main.phone.search, bridge)}. When you type the
                next letter, spidder cancels the search before it, and over HTTP/1.1 it then has to connect again.
              </li>
              <li>
                <Strong>Something to look at.</Strong> With 5,000 people, Reflex shows the page on the phone after{" "}
                {show(result("reflex").big.phone.content.mid, "ms")}, and spidder after {show(spidder.big.phone.content.mid, "ms")}. You see Reflex&apos;s
                first, but can search in spidder&apos;s sooner.
              </li>
              <li>
                <Strong>A long table on a server.</Strong> With 1,000 rows on the phone, spidder + FastAPI is ready after{" "}
                {show(bridge.table.phone.usable.mid, "ms")}. Quicker: {better((f) => f.table.phone.usable, bridge)}.
              </li>
              <li>
                <Strong>Less code.</Strong> The app is {result("streamlit").footprint.app_lines} lines in Streamlit and{" "}
                {spidder.footprint.app_lines} in spidder.
              </li>
              <li>
                <Strong>Python packages next to the page.</Strong> In the server frameworks, the code behind a button can use pandas or any
                other package directly. spidder&apos;s components run in the browser as JavaScript, so that code goes behind an API.
              </li>
              <li>
                <Strong>Years of use.</Strong> spidder is {site.status.toLowerCase()}, at version {site.version}. Most of the others have been used in real
                products for years, and have far more components, examples and answers.
              </li>
            </List>
          </Section>

          <Section id="numbers" title="All the numbers">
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
              head={["", "Ready, far away", "Search, far away", "CPU per search", "Memory per open page", "30 people at once"]}
              rows={frameworks.map((f) => [
                name(f),
                <Runs key="fu" stat={f.far.far.usable} />,
                <Runs key="fs" stat={f.far.far.search} />,
                <span key="c" className="whitespace-nowrap tabular-nums">{f.main.cpu_ms_per_search.toFixed(1)} ms</span>,
                <span key="m" className="whitespace-nowrap tabular-nums">{f.main.mb_per_user.toFixed(2)} MB</span>,
                <span key="p" className="whitespace-nowrap tabular-nums">{show(f.crowd.p50_ms, "ms")}</span>,
              ])}
            />

            <h3 className="mt-10 text-[17px] font-semibold">The rest</h3>
            <WideTable
              head={["", "Version", "Installs", "Lines of code", "People in the HTML", "Accessibility faults"]}
              rows={frameworks.map((f) => [
                name(f),
                <span key="v" className="whitespace-nowrap">{f.version}</span>,
                <span key="i" className="whitespace-nowrap tabular-nums">
                  {f.footprint.install_mb.toFixed(0)} MB{f.footprint.project_mb ? ` + ${f.footprint.project_mb.toFixed(0)} MB per project` : ""}
                </span>,
                f.footprint.app_lines,
                f.seo ? "Yes" : "No",
                f.a11y.rules === 0 ? "None" : `${f.a11y.rules} (${f.a11y.ids.join(", ")})`,
              ])}
            />
            <P>
              &quot;People in the HTML&quot; says if search engines and link previews can read the list without running JavaScript. The rule{" "}
              <C>html-has-lang</C> (the page doesn&apos;t say its language) is one setting away in each framework that fails it.
            </P>
          </Section>

          <Section id="method" title="How we measured">
            <List>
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
          </Section>

          <Section id="limits" title="What this doesn't show">
            <List>
              <li>One small app. A big one, with sign-in, a database and many pages, can turn out differently.</li>
              <li>One machine and one browser. Your times will differ; look at the distances between them.</li>
              <li>
                HTTP/1.1 without encryption. With HTTPS and HTTP/2, as most sites have today, apps that load many files and spidder + FastAPI&apos;s
                search should gain. We haven&apos;t measured that.
              </li>
              <li>How nice each one is to work with. Only you can test that.</li>
            </List>
          </Section>

          <Section id="check" title="Check it yourself">
            <P>
              Download <A href="/benchmarks/runs.json">every run as one file</A>, or read the apps and run the test:{" "}
              <A href={site.benchmarkRepo}>python-ui-benchmark on GitHub</A>. Its README has the commands and every choice we made to keep it fair.
            </P>
          </Section>
        </div>
      </main>
      <Footer />
    </>
  );
}
