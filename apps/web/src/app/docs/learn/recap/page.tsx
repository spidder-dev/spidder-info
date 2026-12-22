import type { ReactNode } from "react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { readError } from "@/lib/demos";
import { chapterHref, chapterIndex, type ChapterSlug } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("recap");

function Ch({ slug, children }: { slug: ChapterSlug; children: ReactNode }) {
  return <A href={chapterHref(slug)}>{children}</A>;
}

export default async function Page() {
  const stringMethod = await readError("string_method");
  return (
    <ChapterLayout
      slug="recap"
      learn={[
        "which React tools spidder leaves out on purpose, and why you don't need them",
        "the course's vocabulary in one place, each word linked to where it was taught",
        "what spidder can't do yet, so you don't go looking for it",
        "where to go next",
      ]}
    >
      <Part id="left-out" kind="concept" title="Left out on purpose">
        <P>
          If you read React tutorials, you will meet tools this course never mentioned. That is not a gap. Each one exists
          to work around component functions running again, and in spidder they don&apos;t (<Ch slug="built-once">chapter {chapterIndex("built-once") + 1}</Ch>).
        </P>

        <H3>Dependency arrays (<C>useEffect</C>)</H3>
        <P>
          In React, you list by hand which values an effect depends on. Forget one and the effect uses stale data; add one
          too many and it runs too often.
        </P>
        <P>
          spidder reads your code and finds the dependencies itself. That is exactly what a wire is: a link from a value to
          the one place that reads it (<Ch slug="wires">chapter {chapterIndex("wires") + 1}</Ch>). There is nothing to list and nothing to forget.
        </P>

        <H3>Memoising (<C>useMemo</C>, <C>useCallback</C>, <C>React.memo</C>)</H3>
        <P>
          React re-runs a component on every change, so expensive work and new functions get recreated each time. These
          tools cache them to skip the repeat.
        </P>
        <P>
          A spidder component body runs once. Your lambdas are made once. A computed value like a filtered list is
          recomputed only when a value it reads changes, and only for the wire that needs it. There is no repeat to skip.
        </P>

        <H3>The rules of hooks</H3>
        <P>
          React requires hooks to be called in the same order on every render: never inside an <C>if</C> or a loop.
        </P>
        <P>
          There is only one &quot;render&quot; in spidder, so order can&apos;t change between runs. You call{" "}
          <C>state()</C> at the top of the component, and the compiler checks how you use it.
        </P>

        <Callout kind="note" title="Timers and fetching follow the same idea">
          The two places React needs <C>useEffect</C> most, timers and loading data, have no dependency list here either.
          A timer belongs to its component and stops when it leaves (<Ch slug="lifetime">chapter {chapterIndex("lifetime") + 1}</Ch>),
          and a <C>fetch</C> whose URL reads state fetches again when that state changes (
          <Ch slug="fetching">chapter {chapterIndex("fetching") + 1}</Ch>).
        </Callout>
      </Part>

      <Part id="words" kind="concept" title="The vocabulary">
        <P>
          spidder keeps five React words where they mean the same thing, and adds five of its own for where it works
          differently.
        </P>
        <H3>Words kept from React</H3>
        <Table
          head={["Word", "Meaning", "Taught in"]}
          rows={[
            [<Strong key="a">component</Strong>, "A function, marked @component, that builds a piece of the page.", <Ch key="b" slug="first-component">Your first component</Ch>],
            [<Strong key="a">props</Strong>, "The values a component takes as parameters. Live: if the caller's value changes, the prop does too.", <Ch key="b" slug="props">Components and props</Ch>],
            [<Strong key="a">children</Strong>, "Elements a caller passes in for the component to place.", <Ch key="b" slug="children-callbacks">Children and callbacks</Ch>],
            [<Strong key="a">render prop</Strong>, <>A prop that takes a function returning elements. spidder calls it a prop that builds elements, hinted <C key="c">Callable[[...], Element]</C>.</>, <Ch key="b" slug="builders">Props that build elements</Ch>],
            [<Strong key="a">key</Strong>, "A stable id on each list row, so the list can keep, move or remove rows.", <Ch key="b" slug="lists">Lists and keys</Ch>],
          ]}
        />
        <H3>spidder&apos;s words</H3>
        <Table
          head={["Word", "Meaning", "Taught in"]}
          rows={[
            [<Strong key="a">build, not render</Strong>, "A component builds its elements once. It is never run again.", <Ch key="b" slug="built-once">Built once</Ch>],
            [<Strong key="a">live value</Strong>, "A value that can change after the build: state, a prop, or a list row's item.", <Ch key="b" slug="live-values">Live values and state</Ch>],
            [<Strong key="a">wire</Strong>, "A compiled link from a live value to one place on the page that shows it.", <Ch key="b" slug="wires">Wires</Ch>],
            [<Strong key="a">computed value</Strong>, "A plain assignment in a component: a live value worked out from others, with no dependency list.", <Ch key="b" slug="computed">Computed values</Ch>],
            [<Strong key="a">no reruns</Strong>, "When a value changes, only its wires are written. No component body runs again.", <Ch key="b" slug="built-once">Built once</Ch>],
            [<Strong key="a">shared state</Strong>, "State made at the top of a module, which every component that imports it reads and sets.", <Ch key="b" slug="shared-state">Shared state</Ch>],
            [<Strong key="a">@js function</Strong>, <>A JavaScript function declared in Python, so calls to it are checked. <C key="c">use=</C> hands it an element.</>, <Ch key="b" slug="javascript">Calling JavaScript</Ch>],
          ]}
        />
        <Definition term="The whole model in one sentence">
          Components build the page once; live values are linked to the page by wires; a change writes only its wires.
        </Definition>
      </Part>

      <Part id="not-yet" kind="concept" title="Not supported yet">
        <P>
          spidder is early. Each of these is a compile error, never a silent miscompile, so you will find out at once if
          you reach for one.
        </P>
        <Table
          head={["Missing", "What happens today"]}
          rows={[
            [<>Some of a class&apos;s rarer features: <C key="a">__call__</C>, <C key="b">__setitem__</C>, <C key="c">__getattr__</C>, <C key="d">IntEnum</C>, <C key="e">StrEnum</C></>, <>Rejected, naming the feature. Methods, properties, inheritance and the common dunder methods compile (<A key="f" href="/docs/expressions">Supported Python</A>).</>],
            ["Some string methods", <>Rejected, with the list of what is supported: <C key="a">expandtabs</C>, <C key="b">translate</C> and <C key="c">encode</C> aren&apos;t, while <C key="d">format</C>, <C key="e">casefold</C>, <C key="f">partition</C> and about forty others are.</>],
            ["Selecting rows in a table", <><C key="a">Table</C> sorts and shows its rows a page at a time, but has no row selection. A cell can hold your own <C key="b">Checkbox</C> (<Ch key="c" slug="builders">Props that build elements</Ch>).</>],
            [<>Modules beyond the ones that compile, such as <C key="a">decimal</C>, <C key="b">fractions</C> or <C key="c">csv</C></>, <>Rejected where you use one, at its line. <C key="d">math</C>, <C key="e">datetime</C>, <C key="f">zoneinfo</C>, <C key="g">re</C>, <C key="h">json</C>, <C key="i">collections</C> and the rest of the list compile (<Ch key="j" slug="standard-library">Python&apos;s standard library</Ch>).</>],
            ["Caching, resumable uploads", "Two components fetching one URL make two requests, and an upload goes in one request that starts again from the beginning if it fails. A failed request can be retried, with retries=."],
            ["Mouse position, dragging elements to reorder them", <>Event values cover forms and files: text, ticks, picks, numbers, keys, and files picked or dropped (<Ch key="a" slug="uploads">Files and uploads</Ch>).</>],
            ["WebAssembly output", "spidder compiles to JavaScript only."],
          ]}
        />
        <P>For example, this handler is rejected, because it calls a string method spidder doesn&apos;t support yet:</P>
        <CodeBlock
          lang="bash"
          code={stringMethod}
        />
      </Part>

      <Part id="next" kind="build" title="Where to go next">
        <List>
          <li>
            <A href="/docs">The reference docs</A>: the exact Python subset, every rule and every compiler error.
          </li>
          <li>
            <A href="/#roadmap">The roadmap</A>: what is coming, in order.
          </li>
          <li>
            <A href="/docs/projects">Start a project</A>: <C>spidder new my-app</C>, then <C>spidder dev</C>, for an
            app of your own.
          </li>
          <li>
            <A href="/#waitlist">Get updates</A>: an email when the next phase ships.
          </li>
        </List>
        <P>
          Or go back to the <Ch slug="project">habit tracker</Ch> and try the exercises you skipped.
        </P>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "Why does spidder have no dependency arrays?",
              options: [
                { text: "Because effects aren't supported at all" },
                { text: "Because the compiler finds what each piece of the page reads and makes a wire for it", correct: true },
                { text: "Because every value is re-read on every change" },
              ],
              explanation: "A dependency list is a hand-written guess at what code reads. The compiler reads the code instead, so the guess is never needed.",
            },
            {
              question: "Which of these is a live value?",
              options: [
                { text: "A string literal in an element" },
                { text: "A component's prop", correct: true },
                { text: "A class name written as plain text" },
              ],
              explanation: "Live values are state, props and list row items: things that can change after the build. Literals never change.",
            },
            {
              question: "You write `on_input=lambda t: set_text(t.expandtabs(4))`. What happens?",
              options: [
                { text: "It compiles, and tabs become spaces" },
                { text: "It compiles, but `.expandtabs()` is ignored" },
                { text: "It is a compile error that lists the string methods spidder supports", correct: true },
              ],
              explanation: "spidder rejects what it can't compile correctly, rather than guessing. `expandtabs` isn't supported yet; the error lists the methods that are.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>Dependency arrays, memoising and the rules of hooks exist because React re-runs components. spidder doesn&apos;t, so it doesn&apos;t need them.</>,
            <>Four React words kept (component, props, children, key), four of spidder&apos;s own (build not render, live value, wire, no reruns).</>,
            <>What isn&apos;t supported is a compile error, never a silent surprise.</>,
            <>You now know the whole model. The rest is practice.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
