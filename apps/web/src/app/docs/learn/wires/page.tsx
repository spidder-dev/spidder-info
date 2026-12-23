import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("wires");

/** 1-based numbers of every line containing `needle`. Throws if there are none, so a stale mark fails the build. */
function linesWith(code: string, needle: string): number[] {
  const lines = code
    .split("\n")
    .map((l, i) => (l.includes(needle) ? i + 1 : 0))
    .filter(Boolean);
  if (lines.length === 0) throw new Error(`linesWith: "${needle}" not found`);
  return lines;
}

export default async function Page() {
  const [counter, toggle, tasks, list] = await Promise.all([
    readLearnDemo("counter"),
    readLearnDemo("toggle"),
    readLearnDemo("tasks"),
    readLearnDemo("list"),
  ]);
  // The report's lines, read from it, so the table can't fall out of step with the file.
  const reportLine = (pattern: RegExp): string => {
    const found = toggle.explain.match(pattern);
    if (!found) throw new Error(`wires: ${pattern} not found in toggle's report`);
    return found[1];
  };
  const faqLine = reportLine(/^Faq \(line (\d+)\)/m);
  const isOpenLine = reportLine(/^\s+is_open\s+state, line (\d+)/m);
  const buttonLine = reportLine(/→ text in <button>\s+line (\d+)/);

  return (
    <ChapterLayout
      slug="wires"
      learn={[
        "learn what a wire is, and the five things a wire can write",
        "read a spidder explain report line by line, including its qualifiers and summary",
        "predict a component's wires before the compiler shows them, then check",
        "find each wire in the compiled JavaScript",
      ]}
    >
      <Part id="wire" kind="concept" title="The link from a value to the page">
        <P>
          In <A href={chapterHref("live-values")}>chapter {chapterIndex("live-values") + 1}</A> the counter had one live value, <C>count</C>, and the
          compiler reported two links from it, one to each piece of text that shows it. Those links have a name.
        </P>
        <Definition term="Wire">
          The compiled link from a live value to the <Strong>one thing on the page it writes</Strong>. The compiler builds
          every wire ahead of time. When a live value changes, its wires are written, and nothing else on the page is
          touched.
        </Definition>
        <P>
          Wires are how &quot;nothing re-runs&quot; from <A href={chapterHref("built-once")}>chapter {chapterIndex("built-once") + 1}</A> actually works.
          Nothing needs to re-run to find out what changed, because each value already knows exactly what it writes.
        </P>
      </Part>

      <Part id="kinds" kind="concept" title="The five kinds of wire">
        <P>A wire always writes one thing. There are five kinds of thing it can write:</P>
        <Table
          head={["A wire can write", "explain shows it as", "You'll meet it in"]}
          rows={[
            ["A piece of text", <C key="a">text in &lt;p&gt;</C>, <A key="l" href={chapterHref("live-values")}>chapter {chapterIndex("live-values") + 1}</A>],
            ["A class or other attribute", <><C key="b">class of &lt;span&gt;</C>, <C key="b2">`disabled` of &lt;button&gt;</C></>, <A key="l" href={chapterHref("attributes")}>chapter {chapterIndex("attributes") + 1}</A>],
            ["Which part of a conditional shows", <C key="c">whether &lt;div&gt; or &lt;p&gt; shows</C>, <A key="l" href={chapterHref("conditionals")}>chapter {chapterIndex("conditionals") + 1}</A>],
            ["Which rows a list has", <C key="d">which rows the list in &lt;ul&gt; has</C>, <A key="l" href={chapterHref("lists")}>chapter {chapterIndex("lists") + 1}</A>],
            ["A child component's prop", <C key="e">prop `label` of Badge</C>, <A key="l" href={chapterHref("props")}>chapter {chapterIndex("props") + 1}</A>],
          ]}
        />
        <P>
          The last kind is special: a prop wire doesn&apos;t write to the page itself. It carries on into the child
          component, where it continues as that component&apos;s own wires. That is how a change stays precise even
          when it crosses from one component into another.
        </P>
      </Part>

      <Part id="reading" kind="concept" title="Reading spidder explain">
        <P>
          <C>spidder explain file.py</C> prints every live value in a file and its wires. It is read off the same
          compiled form the JavaScript is generated from, so it shows what will actually run. Here is the report for a
          small FAQ panel you will build in <A href={chapterHref("conditionals")}>chapter {chapterIndex("conditionals") + 1}</A>:
        </P>
        <WireMap explain={toggle.explain} />
        <H3>Line by line</H3>
        <Table
          head={["Part of the report", "What it tells you"]}
          rows={[
            [<C key="a">Faq (line {faqLine})</C>, "A component, and where it starts in your file."],
            [<C key="b">is_open  state, line {isOpenLine}</C>, "A live value: its name, where it comes from (state, prop, or a list row's item) and the line that declares it."],
            [<C key="c">→ text in &lt;button&gt;  line {buttonLine}</C>, "One wire: what it writes, and the line of the expression that feeds it."],
            [<C key="d">(while &lt;div&gt; shows)</C>, "This wire exists only while that part of a conditional is on the page. When it is hidden, the wire is switched off."],
            [<C key="e">(in each row)</C>, "This wire is copied into every row of a list: one wire per row."],
          ]}
        />
        <P>
          So this report says: <C>is_open</C> writes the button&apos;s text and decides which part shows; <C>reads</C>{" "}
          writes one paragraph, but only while the answer is open, and decides whether a small note appears.
        </P>
        <H3>The summary</H3>
        <P>The last lines count everything up, and are worth reading every time:</P>
        <List>
          <li>
            <Strong>&quot;1 component · 2 live values · 4 wires&quot;</Strong>: the size of the moving parts.
          </li>
          <li>
            <Strong>&quot;8 elements and 4 text nodes are built once and never written again&quot;</Strong>: everything
            with no wire. After the page is built, nothing ever touches these.
          </li>
        </List>
        <H3>Wires across components</H3>
        <P>
          When a file has several components, each gets its own section, and prop wires show how they connect. This is
          the three-component example from <A href={chapterHref("props")}>chapter {chapterIndex("props") + 1}</A>:
        </P>
        <WireMap explain={tasks.explain} />
        <P>
          Follow one change down: <C>tasks</C> decides which rows exist; each row&apos;s <C>task</C> feeds{" "}
          <C>TaskRow</C>&apos;s <C>task</C> prop; that prop writes a class, a text and two props of <C>Badge</C>; and
          those write <C>Badge</C>&apos;s text and class. A change travels only along these lines.
        </P>
      </Part>

      <Part id="notes" kind="concept" title="When a value writes nothing">
        <P>
          Sometimes a value has no wires at all. The report says so, because it might be a mistake. Here is the shopping
          list from <A href={chapterHref("lists")}>chapter {chapterIndex("lists") + 1}</A>:
        </P>
        <WireMap explain={list.explain} />
        <P>
          <C>next_id</C> is <Strong>not on the page</Strong>: only event handlers read it. In this app that is on
          purpose, because it only exists to make new ids. If you expected to see a value on the page and it has this
          note, the report has just told you where to look.
        </P>
      </Part>

      <Part id="predict" kind="build" title="Predict, then check">
        <P>
          The best way to learn wires is to guess them first. Here is the FAQ panel&apos;s source. Before scrolling back up
          to its report, work out which values it has and what each one writes.
        </P>
        <CodeBlock lang="python" title="toggle.py" code={toggle.python} />
        <Step n={1} title="List the live values">
          <P>
            Look for <C>state(...)</C> lines. There are two: <C>is_open</C> and <C>reads</C>.
          </P>
        </Step>
        <Step n={2} title="Find every place each one is read in the view">
          <P>
            <C>is_open</C> is read by the button&apos;s text and by the big <C>... if is_open else ...</C>.{" "}
            <C>reads</C> is read by the f-string inside the open answer, and by <C>... if reads &gt;= 3 else None</C>. The
            handlers read them too, but handlers aren&apos;t wires: they run on a click, they don&apos;t write the page
            when a value changes.
          </P>
        </Step>
        <Step n={3} title="Check against the compiler">
          <CodeBlock lang="bash" title="Terminal" code={`spidder explain toggle.py`} />
          <P>
            Four wires, as predicted, with one detail you might have missed: the f-string&apos;s wire is marked{" "}
            <C>(while &lt;div&gt; shows)</C>, because that paragraph only exists while the answer is open.
          </P>
        </Step>
        <Step n={4} title="Watch them work">
          <P>
            Open the answer, then click &quot;I read it&quot; a few times. Each click on it writes the paragraph&apos;s
            text, and the third shows the note.
          </P>
          <LiveExample src="/live/learn/toggle.js" exportName="Faq" title="toggle.py, compiled and running" />
        </Step>
      </Part>

      <Part id="compiled" kind="build" title="Find the wires in the compiled code">
        <P>
          Each wire is a few lines of the generated JavaScript. In the counter, the two text wires are the two marked
          lines:
        </P>
        <CodeBlock lang="javascript" title="dist/counter.js" code={counter.compiled} mark={linesWith(counter.compiled, "__rt.effect(")} />
        <P>
          <C>__rt.effect(() =&gt; {"{ ... }"})</C> runs the function inside it once, and notes which values it read (here,{" "}
          <C>count.get()</C>). After that, it runs again whenever one of those values changes. Its body writes one text
          node: <C>__txt3.data = ...</C> sets the text. That is a wire.
        </P>
        <Table
          head={["Kind of wire", "What it looks like in the output"]}
          rows={[
            ["Text", <C key="a">__rt.effect(() =&gt; {"{ __txt3.data = ... }"})</C>],
            ["Attribute", <C key="b">__rt.effect(() =&gt; __rt.attr(el, &quot;class&quot;, ...))</C>],
            ["Which part shows", <C key="c">__rt.when(() =&gt; is_open.get(), ...)</C>],
            ["Which rows a list has", <C key="d">__rt.each(() =&gt; tasks.get(), ...)</C>],
            ["A child's prop", <C key="e">Badge({"{ label: () => ... }"})</C>],
          ]}
        />
        <Callout kind="note" title="Why the counter shows two writes per click">
          Today, a text wire writes its node every time its value changes, even if the text comes out the same. When{" "}
          <C>count</C> goes from 1 to 2, &quot;Keep going.&quot; is written again with the same words. Attribute wires
          already skip writes that wouldn&apos;t change anything; text wires don&apos;t yet.
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "What is a wire?",
              options: [
                { text: "A function that re-runs the component" },
                { text: "The compiled link from a live value to the one thing on the page it writes", correct: true },
                { text: "A connection between two components" },
              ],
              explanation: "Each wire writes one thing: a text, an attribute, which part shows, which rows a list has, or a child's prop.",
            },
            {
              question: "A wire is marked `(while <div> shows)`. What does that mean?",
              options: [
                { text: "It writes only while that part of a conditional is on the page", correct: true },
                { text: "It writes the `<div>` once" },
                { text: "It is slower than other wires" },
              ],
              explanation: "When the `<div>` is hidden, the wire is switched off, so hidden parts never update.",
            },
            {
              question: "`spidder explain` says a value is `not on the page: only event handlers read it`. What should you do?",
              options: [
                { text: "Nothing, if you only use it in handlers (like an id counter); check your view if you expected to see it", correct: true },
                { text: "Delete it: it is a compile error" },
                { text: "Wrap it in a function so it becomes live" },
              ],
              explanation: "It is a note, not an error. It points at values that never reach the page, which is sometimes intended.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A <Strong>wire</Strong> links one live value to one thing on the page. A change writes its wires and nothing else.</>,
            <>Wires write text, attributes, which part of a conditional shows, which rows a list has, or a child&apos;s prop.</>,
            <><C>spidder explain</C> lists every value and its wires; <C>(while … shows)</C> and <C>(in each row)</C> say when and how often.</>,
            <>In the compiled JavaScript, a text or attribute wire is an <C>__rt.effect(...)</C>.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
