import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { PagedLayout } from "@/components/docs/PagedLayout";
import { A, C, Callout, List, P, Strong, Table } from "@/components/docs/prose";
import { Explorer } from "@/components/how/Explorer";
import { UpdateLab } from "@/components/learn/UpdateLab";
import { WireMap } from "@/components/learn/WireMap";
import { readDemo, readLearnDemo } from "@/lib/demos";
import { docsGroupOf, docsHref, docsPagedToc, docsSections } from "@/lib/docs";
import { lineOf } from "@/lib/highlight";
import { howAnchor, type HowStepId } from "@/lib/how";
import { chapterHref } from "@/lib/learn";
import { pageMetadata } from "@/lib/metadata";

/** This page's entry in the docs: its label, its description and where it sits in the sidebar. */
const SECTION = docsSections.find((s) => s.id === "how-it-works")!;

export const metadata: Metadata = pageMetadata({
  title: `${SECTION.label} · Docs`,
  description: SECTION.description,
  path: docsHref(SECTION.id),
});

/** The counter this page runs and explains. Its source, compiled module and report are read from the files the demo script made. */
const DEMO = "docs_counter";

/** One top-level function of a module, from its first line to its closing brace. */
function fn(source: string, signature: string): string {
  const start = source.indexOf(signature);
  if (start === -1) throw new Error(`docs/how-it-works: ${signature} not found`);
  return source.slice(start, source.indexOf("\n}\n", start) + 2);
}

/** The line holding `needle`, trimmed. Throws through lineOf if it is gone, so the build fails instead of the page lying. */
function lineWith(code: string, needle: string): string {
  return code.split("\n")[lineOf(code, needle) - 1].trim();
}

/** A number the explain report states, such as its element count. */
function reported(explain: string, pattern: RegExp): number {
  const match = pattern.exec(explain);
  if (!match) throw new Error(`docs/how-it-works: ${pattern} not found in the explain report`);
  return Number(match[1]);
}

function Step({ id, n, phase, title, children }: { id: HowStepId; n: number; phase: string; title: string; children: ReactNode }) {
  return (
    <section
      id={howAnchor(id)}
      aria-labelledby={`${howAnchor(id)}-title`}
      className="scroll-mt-28 border-t border-white/[0.07] py-10 first:border-t-0 first:pt-0 lg:py-12"
    >
      <p className="eyebrow">
        Step {n} · {phase}
      </p>
      <h2 id={`${howAnchor(id)}-title`} className="mt-2 text-[clamp(1.35rem,2vw,1.6rem)] leading-snug font-semibold tracking-[-0.02em] text-balance">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A dark panel holding preformatted text that isn't code in a language, such as a syntax tree. */
function Panel({ title, note, children }: { title: string; note?: string; children: string }) {
  return (
    <figure className="keep-dark my-6 overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900">
      <figcaption className="flex h-10 items-center justify-between gap-3 border-b border-white/[0.07] px-4">
        <span className="truncate font-mono text-[12px] text-silk-2">{title}</span>
        {note && <span className="hidden shrink-0 text-[11.5px] text-silk-3 sm:inline">{note}</span>}
      </figcaption>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-[1.75] text-silk-2" data-lenis-prevent-horizontal>
        {children}
      </pre>
    </figure>
  );
}

function Question({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group rounded-xl border border-white/[0.08] bg-ink-900 open:border-white/[0.14]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-3.5 text-[15px] font-medium text-silk">
        {q}
        <span aria-hidden className="text-venom-bright transition-transform duration-200 group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="px-5 pb-4 [&_p:first-child]:mt-0">{children}</div>
    </details>
  );
}

export default async function HowItWorksPage() {
  const [python, compiled, explain, runtime, twoWires, sizesJson] = await Promise.all([
    readDemo(`spidder/${DEMO}.py`),
    readDemo(`public/live/${DEMO}.js`),
    readDemo(`public/live/explain/${DEMO}.txt`),
    readDemo("public/live/runtime.js"),
    readLearnDemo("counter"),
    readDemo("public/live/learn/release/sizes.json"),
  ]);

  // Where things are in the source, so the page's line numbers follow the file.
  const line = {
    decorator: lineOf(python, "@component"),
    def: lineOf(python, "def Counter"),
    state: lineOf(python, "state(0)"),
    ret: lineOf(python, "return div("),
    text: lineOf(python, 'f"Clicks: {count}"'),
    plus: lineOf(python, '"+1"'),
    reset: lineOf(python, '"Reset"'),
    inc: lineOf(python, "set_count(count + 1)"),
    zero: lineOf(python, "set_count(0)"),
  };
  const js = {
    signal: lineOf(compiled, "__rt.devState("),
    effect: lineOf(compiled, "__rt.effect("),
    click: lineWith(compiled, 'addEventListener("click"'),
    effectLine: lineWith(compiled, "__rt.effect("),
  };

  // What mounting builds, as the report counts it: the nodes never written again, plus the text nodes its wires write.
  const staticElements = reported(explain, /(\d+) elements? and \d+ text nodes? are built once/);
  const staticTexts = reported(explain, /\d+ elements? and (\d+) text nodes? are built once/);
  const wires = reported(explain, /(\d+) wires?\s*$/m);
  const wiredTexts = (explain.match(/→ text in /g) ?? []).length;
  const built = { elements: staticElements, textNodes: staticTexts + wiredTexts };

  const sizes = JSON.parse(sizesJson) as Record<"counter", { release: number }>;
  const counterKb = `${(sizes.counter.release / 1000).toFixed(1)} KB`;

  const mount = fn(runtime, "export function mount(");
  const tree = [
    `FunctionDef  Counter                          line ${line.def}`,
    `├─ decorator  component                     line ${line.decorator}`,
    `├─ Assign     count, set_count = …          line ${line.state}`,
    `│  └─ Call    state(0)`,
    `└─ Return                                   line ${line.ret}`,
    `   └─ Call    div(className=…, children=[…])`,
    `      ├─ Call  p(…)                          line ${line.text}`,
    `      │  └─ FString  "Clicks: {count}"`,
    `      └─ Call  div(className=…, children=[…])`,
    `         ├─ Call  button("+1", on_click=Lambda)     line ${line.plus}`,
    `         └─ Call  button("Reset", on_click=Lambda)  line ${line.reset}`,
  ].join("\n");

  return (
    <PagedLayout
      toc={docsPagedToc}
      current={docsHref(SECTION.id)}
      eyebrow={`${docsGroupOf(SECTION.id)} · How it works`}
      title="From a Python file to one write on the page"
      wide
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
        <div>
          <p className="max-w-2xl text-[16px] leading-relaxed text-pretty text-silk-2">
            spidder does its thinking at build time. Follow one small counter through the compiler, then click it: the
            panel runs the real compiled module and shows the one wire each click goes down.
          </p>
        </div>
        <dl className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] sm:grid-cols-3">
          {[
            [`${wires} ${wires === 1 ? "wire" : "wires"}`, "worked out by the compiler, from the value that changes to the one node it writes"],
            [`${built.elements + built.textNodes - wiredTexts} of ${built.elements + built.textNodes}`, "nodes the counter builds are never written again"],
            [counterKb, "the counter's whole release build, gzipped, runtime included"],
          ].map(([figure, label]) => (
            <div key={label} className="flex flex-col-reverse bg-ink-900 px-5 py-4">
              <dt className="mt-1 text-[13px] leading-snug text-silk-2">{label}</dt>
              <dd className="font-mono text-[22px] font-semibold tracking-tight text-silk">{figure}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* The panel needs about 590px for its tabs and pipeline, so it sits beside the steps only from 1440px wide;
          narrower, the two stack at the docs' usual reading width. */}
      <div className="mt-12 grid max-w-[760px] grid-cols-[minmax(0,1fr)] gap-10 min-[1440px]:mt-16 min-[1440px]:max-w-none min-[1440px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="min-[1440px]:sticky min-[1440px]:top-24 min-[1440px]:self-start">
          <Explorer src={`/live/${DEMO}.js`} built={built} />
          <p className="mt-3 text-[12.5px] leading-relaxed text-silk-3">
            The counter is <span className="font-mono text-silk-2">{DEMO}.py</span>, compiled by the real compiler. A{" "}
            <span className="font-mono text-silk-2">MutationObserver</span> counts each change it makes to the page, and
            the wire is drawn only after a write has happened.
          </p>
        </div>

        <div>
          <Step id="write" n={1} phase="Build time" title="You write a component in plain Python">
            <P>
              This is the counter the panel runs, read from the file this site compiles. A component is a function
              marked <C>@component</C>. <C>state(0)</C> gives it a value that can change, <C>count</C>, and a setter,{" "}
              <C>set_count</C>.
            </P>
            <CodeBlock code={python} lang="python" title={`${DEMO}.py`} mark={[line.state, line.text]} />
            <P>
              The <C>spidder</C> package you import from holds declarations only, so your editor can complete names
              and check types. Running the file with Python doesn&apos;t start a server or draw anything, and calling a component
              raises an error telling you to compile it. The Python is read, never run.
            </P>
          </Step>

          <Step id="parse" n={2} phase="Build time · the compiler" title="Parse: the file becomes a syntax tree">
            <P>
              <C>spidder dev</C> and <C>spidder build</C> run the compiler, a native program written in Rust that comes
              inside the wheel, so there is no Rust, Node or npm to install. It reads the file with{" "}
              <C>ruff_python_parser</C>, the parser Ruff uses. This part is off the shelf.
            </P>
            <Panel title={`the syntax tree of ${DEMO}.py`} note="simplified">
              {tree}
            </Panel>
            <P>
              Files your app imports, such as <C>from parts import Card</C>, are parsed too, each once and dependencies
              first, so every call into them can be checked against its real signature.
            </P>
          </Step>

          <Step id="analyse" n={3} phase="Build time · the compiler" title="Analyse: every decision is made here">
            <P>
              This is the hard part. The analyser checks that the file stays inside the part of Python spidder
              supports, then works out what every expression reads. Anything computed from a live value is live
              too, and each place a live value is shown gets a <Strong>wire</Strong>. For the counter:
            </P>
            <Table
              head={["In the source", "What the analyser decides"]}
              rows={[
                [<C key="a">count, set_count = state(0)</C>, <>A <Strong key="b">live value</Strong>, <C key="c">count</C>, and its setter. Line {line.state}.</>],
                [<C key="a">{'f"Clicks: {count}"'}</C>, <>Reads <C key="b">count</C>, so the text in <C key="c">{"<p>"}</C> gets <Strong key="d">one wire</Strong>. Line {line.text}.</>],
                [<C key="a">lambda: set_count(count + 1)</C>, <>Reads <C key="b">count</C> only when clicked: an event handler, not a wire. Line {line.inc}.</>],
                [<C key="a">lambda: set_count(0)</C>, <>Reads nothing live: an event handler. Line {line.zero}.</>],
                [<><C key="a">{'"+1"'}</C>, <C key="b">{'"Reset"'}</C>, every <C key="c">className</C></>, "Never change: built once and never written again."],
              ]}
            />
            <P>
              Python&apos;s own rules are settled here as well: what counts as true, what <C>==</C> means for two
              lists, what <C>+</C> does. They are written into the IR explicitly, so the next stage never has to guess.
            </P>
            <Callout kind="note" title="Code it can't compile stops here">
              Python spidder doesn&apos;t support is rejected at build time, with the file, line and column, and often a
              suggested fix, before anything ships. <A href="/docs/errors">See the real errors</A>.
            </Callout>
          </Step>

          <Step id="ir" n={4} phase="Build time · the compiler" title="The IR: the decisions, written down">
            <P>
              What the analyser decides is stored as <C>ComponentIR</C>: each component as plain data, with its props,
              its signals and the tree of nodes it builds, and which value feeds which node. It is the contract
              between the analyser, which reads Python, and the generator, which writes JavaScript.
            </P>
            <P>
              <C>spidder explain</C> prints it. This is the report for the counter, read off the same IR the
              JavaScript is generated from, so it shows what will actually run:
            </P>
            <WireMap explain={explain.trimEnd()} />
            <P>
              The VS Code extension shows the same thing above each value as you work, and{" "}
              <C>spidder explain --json</C> prints it for other editors. Because the IR sits between the stages, a
              WebAssembly back end, which is planned, would replace only the next one.
            </P>
          </Step>

          <Step id="generate" n={5} phase="Build time · the compiler" title="Generate: small JavaScript you can read">
            <P>The generator spells the IR out as an ES module. Here is the counter&apos;s, exactly as the panel runs it:</P>
            <CodeBlock code={compiled} lang="javascript" title={`${DEMO}.js`} mark={[js.signal, js.effect]} />
            <List>
              <li>
                <C>{'__rt.devState("Counter.count", 0)'}</C> is <C>count</C>: a signal, a value that remembers which
                effects read it. A development build names it, so <C>spidder dev</C> can keep its value when you save;
                a release build writes <C>__rt.signal(0)</C>.
              </li>
              <li>
                <C>__rt.effect(…)</C> is the wire. It writes one text node, and it is the only code that runs again
                when <C>count</C> changes. <C>__rt.str</C> turns the value into text the way Python&apos;s{" "}
                <C>str()</C> does, so <C>True</C> shows as <C>True</C>.
              </li>
              <li>
                <C>{'"+1"'}</C> and <C>{'"Reset"'}</C> are plain <C>createTextNode</C> calls: built once, with no effect.
              </li>
              <li>
                The handlers read <C>count.get()</C> when clicked. Outside an effect, reading subscribes nothing, so a
                handler is never a wire.
              </li>
            </List>
            <P>
              <C>spidder dev</C> serves modules like this one with <C>runtime.js</C> beside them and reloads on save.{" "}
              <C>spidder build</C> writes one minified file holding your components and only the part of the runtime
              they use: {counterKb} gzipped for a counter like this one, measured when this site was built.
            </P>
          </Step>

          <Step id="mount" n={6} phase="Run time" title="Mount: the body runs once">
            <P>
              In the browser, <C>mount</C> runs the component one time. This is the runtime&apos;s own{" "}
              <C>mount</C>, read from the file the panel loads:
            </P>
            <CodeBlock code={mount} lang="javascript" title="runtime.js: mount" />
            <List>
              <li>
                <C>untrack</C> means reading <C>count</C> while the body builds the page subscribes nothing. Only the
                effect inside it subscribes.
              </li>
              <li>
                <C>scope</C> keeps track of the effects the component starts, so the function <C>mount</C> returns
                stops them all when the component leaves.
              </li>
            </List>
            <P>
              For the counter that is {built.elements} elements and {built.textNodes} text nodes, built once. The effect
              runs straight away to write the first <C>Clicks: 0</C>, and then the body is done for good. No virtual
              tree is kept, so there is nothing to compare later.
            </P>
          </Step>

          <Step id="click" n={7} phase="Run time · every click" title="Click: one write, nothing re-runs">
            <P>Press +1 in the panel. This is what happens, in order:</P>
            <ol className="my-6 flex flex-col gap-3">
              {[
                <>
                  The click handler runs. It reads <C>count</C> and calls the setter:
                  <code className="mt-2 block overflow-x-auto rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 font-mono text-[12.5px] whitespace-pre text-silk">
                    {js.click}
                  </code>
                </>,
                <>
                  The signal stores the new value and schedules the effects that read it: here, one. If the new value is
                  the same as the old one, it stops there. Press Reset while the counter shows 0: nothing is written.
                </>,
                <>
                  When the handler has finished, the runtime runs what it scheduled, together, in one microtask. An
                  effect that several changes in one handler affect still runs once.
                </>,
                <>
                  The effect writes its one text node:
                  <code className="mt-2 block overflow-x-auto rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 font-mono text-[12.5px] whitespace-pre text-silk">
                    {js.effectLine}
                  </code>
                </>,
              ].map((body, i) => (
                <li key={i} className="flex gap-4 rounded-xl border border-white/[0.08] bg-ink-900 p-4">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-venom font-mono text-[13px] font-semibold text-on-venom">
                    {i + 1}
                  </span>
                  <div className="min-w-0 text-[14.5px] leading-relaxed text-silk-2">{body}</div>
                </li>
              ))}
            </ol>
            <P>
              The numbers under the counter come from a <C>MutationObserver</C> watching it: one text write per click,
              nothing created, moved or removed. <C>Counter()</C> doesn&apos;t run again and nothing is compared.{" "}
              <A href={chapterHref("under-the-hood")}>Under the hood</A> reads the runtime line by line.
            </P>
          </Step>
        </div>
      </div>

      <section id="compare" aria-labelledby="compare-title" className="mt-14 scroll-mt-28 lg:mt-20">
        <p className="eyebrow">Compared</p>
        <h2 id="compare-title" className="mt-3 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-semibold tracking-[-0.025em] text-balance">
          What one click costs, three ways
        </h2>
        <P className="max-w-3xl">
          When you click a button, Streamlit re-runs your whole script, React re-runs the component and diffs what it
          returns, and spidder writes the wires of the value that changed. The lab below carries out the three ways
          a page can be updated, rebuilding it, diffing a virtual DOM and writing surgically, on a small model of a
          counter, so its counts are computed, not drawn. <A href={chapterHref("how-pages-update")}>How a page
          updates</A> goes through it slowly.
        </P>
        <UpdateLab />
      </section>

      <section id="more-wires" aria-labelledby="more-wires-title" className="mt-14 scroll-mt-28 lg:mt-20">
        <p className="eyebrow">Going further</p>
        <h2 id="more-wires-title" className="mt-3 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-semibold tracking-[-0.025em] text-balance">
          A value can feed more than one place
        </h2>
        <P className="max-w-3xl">
          The tutorial&apos;s counter shows <C>count</C> twice, so it gets two wires. A click writes both text nodes,
          even when &quot;Keep going.&quot; comes out the same: spidder writes every wire of the value that changed,
          and nothing else.
        </P>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 lg:grid-cols-2">
          <CodeBlock
            code={twoWires.python}
            lang="python"
            title={twoWires.file}
            mark={[lineOf(twoWires.python, 'f"Clicks: {count}"'), lineOf(twoWires.python, "Keep going.")]}
          />
          <WireMap explain={twoWires.explain} />
        </div>
        <P className="max-w-3xl">
          A wire doesn&apos;t only write text. It can set a class or another attribute, choose which branch of a
          conditional shows, decide which rows a list has, or pass a prop to a child component, where it continues as
          that component&apos;s wires. <A href={chapterHref("wires")}>Wires</A>, in the tutorial, shows each.
        </P>
      </section>

      <section id="questions" aria-labelledby="questions-title" className="mt-14 max-w-3xl scroll-mt-28 lg:mt-20">
        <p className="eyebrow">Questions</p>
        <h2 id="questions-title" className="mt-3 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-semibold tracking-[-0.025em]">
          What people ask
        </h2>
        <div className="mt-8 flex flex-col gap-3">
          <Question q="Does any Python run in the browser?">
            <P>
              No. The browser gets JavaScript, the module and the runtime. Your Python is read by the compiler on your
              machine, and the package you import from holds declarations only.
            </P>
          </Question>
          <Question q="Is there a virtual DOM?">
            <P>
              No. The component body runs once and keeps no tree, so there is nothing to diff. It is the model Solid.js
              and Leptos use, reached from Python.
            </P>
          </Question>
          <Question q="How much JavaScript does the browser download?">
            <P>
              The counter&apos;s whole release build is {counterKb} gzipped, runtime included. An app ships only the part
              of the runtime it uses. <A href="/docs/release">Release builds</A> has the numbers for bigger apps.
            </P>
          </Question>
          <Question q="What happens to code spidder can't compile?">
            <P>
              The build stops with an error that names the file, line and column, and often suggests a fix. Nothing is
              shipped that the compiler didn&apos;t understand. <A href="/docs/errors">Errors</A> shows real ones.
            </P>
          </Question>
          <Question q="Why JavaScript, and not WebAssembly?">
            <P>
              The speed comes from skipping the virtual DOM, not from WebAssembly. WebAssembly can&apos;t touch the DOM
              directly; it goes through JavaScript either way. So spidder ships readable JavaScript first. A
              WebAssembly back end is planned, and it replaces only the Generate stage.
            </P>
          </Question>
          <Question q="How do I see the wires in my own app?">
            <P>
              Run <C>spidder explain app.py</C>. It lists every live value and the nodes it writes, with line numbers,
              and points out a value no wire reads. The VS Code extension shows the same above each value.
            </P>
          </Question>
          <Question q="What about long lists?">
            <P>
              A list&apos;s wire decides which rows it has. Rows keep their identity by key across changes, and the
              runtime moves the fewest nodes it can. <A href="/docs/lists">Lists</A> explains keys.
            </P>
          </Question>
        </div>
      </section>

      <section aria-labelledby="try-title" className="mt-14 lg:mt-20">
        <div className="grid items-center gap-8 rounded-2xl border border-white/[0.08] bg-ink-900 p-6 sm:p-8 lg:grid-cols-2">
          <div>
            <h2 id="try-title" className="text-[clamp(1.4rem,2.4vw,1.75rem)] leading-tight font-semibold tracking-[-0.025em]">
              See the wires in your own code
            </h2>
            <P>Make a project, then ask spidder what each value writes.</P>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={chapterHref("how-pages-update")}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-venom px-5 text-[15px] font-semibold text-on-venom transition-colors hover:bg-venom-deep"
              >
                Start the tutorial
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex h-11 items-center rounded-xl border border-white/15 px-5 text-[15px] font-semibold text-silk transition-colors hover:border-white/30"
              >
                Read the docs
              </Link>
            </div>
          </div>
          <CodeBlock code={"pip install spidder\nspidder new myapp && cd myapp\nspidder explain app.py"} lang="bash" className="my-0" />
        </div>
      </section>
    </PagedLayout>
  );
}
