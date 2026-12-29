import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { lineOf } from "@/lib/highlight";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("props");

/** The text of one exported function in a compiled module. */
function exportedFunction(code: string, name: string): string {
  const start = code.indexOf(`export function ${name}(`);
  if (start === -1) throw new Error(`exportedFunction: ${name} not found`);
  const end = code.indexOf("\n}\n", start);
  return code.slice(start, end + 2);
}

export default async function Page() {
  const [tasks, unknownProp, propType, missingProp, tooMany, rowFragment] = await Promise.all([
    readLearnDemo("tasks"),
    readError("unknown_prop"),
    readError("prop_type"),
    readError("missing_prop"),
    readError("too_many_args"),
    readError("row_fragment"),
  ]);
  const badgeJs = exportedFunction(tasks.compiled, "Badge");

  return (
    <ChapterLayout
      slug="props"
      learn={[
        "split a page into small components and use one inside another",
        "pass props, with defaults, by position or by keyword",
        "see how a changing prop keeps its wire across the component boundary",
        "learn what type hints tell the compiler, and how every call is checked",
      ]}
    >
      <Part id="split" kind="concept" title="Splitting a page into components">
        <P>
          So far every example has been one component. Real pages repeat things: a status badge appears on every task, a
          row looks the same for every item. In Python you would pull repeated code into a function. In spidder you do
          exactly that: write another <C>@component</C> and call it.
        </P>
        <CodeBlock
          lang="python"
          code={`@component
def Badge(label: str):
    return span(label, className="rounded-full px-2 text-xs")


@component
def Header():
    return div(h2("Today"), Badge("3 open"))    # a component, used like an element`}
        />
        <List>
          <li>
            A file can hold any number of components, and a component can use one defined further down, as Python allows.
            The page starts with the <Strong>last</Strong> one, so put the component that holds the whole page at the end.
          </li>
          <li>
            Every component in the file is compiled and exported, so you can <C>mount</C> any of them.
          </li>
          <li>A call to a component works anywhere an element does: as a child, inside a conditional, as a list row.</li>
        </List>
        <Callout kind="note" title="One file, for now">
          In this chapter every component lives in one file. Components can also be imported from other files, with
          ordinary Python imports, and every call is still checked. That comes in{" "}
          <A href={chapterHref("files")}>chapter {chapterIndex("files") + 1}</A>, once you have built a whole app.
        </Callout>
      </Part>

      <Part id="props" kind="concept" title="Props are parameters">
        <Definition term="Props">
          A component&apos;s parameters. The caller passes them by calling the component, exactly as you would call a
          Python function.
        </Definition>
        <P>Python&apos;s own rules decide which argument goes to which parameter:</P>
        <CodeBlock
          lang="python"
          code={`@component
def Badge(label: str, tone: str = "slate", *, large: bool = False):
    return span(label, className="text-lg" if large else "text-xs")


Badge("New")                                   # tone="slate", large=False
Badge("New", "green")                          # by position
Badge(label="New", tone="green", large=True)   # by keyword
Badge(f"Count {count}")                        # a live value: more on this below`}
        />
        <Table
          head={["You write", "It means"]}
          rows={[
            [<C key="a">tone: str = &quot;slate&quot;</C>, "A default: the caller can leave it out."],
            [<C key="b">*, large: bool = False</C>, <>Keyword-only: it must be passed as <C key="c">large=True</C>, never by position.</>],
            [<><C key="d">*args</C>, <C key="e">**kwargs</C>, positional-only</>, "Not supported yet: a compile error that says so."],
          ]}
        />
      </Part>

      <Part id="live-props" kind="concept" title="A prop can be live">
        <P>
          In <A href={chapterHref("live-values")}>chapter {chapterIndex("live-values") + 1}</A> you met the three sources of live values. A prop is the
          second one. When the caller passes something that changes, like <C>Badge(f&quot;Count {"{count}"}&quot;)</C>, the
          badge has to follow it.
        </P>
        <P>
          Here is the problem. The badge&apos;s body runs once, when it is built. If the caller handed over the label as a
          plain value, the badge would read it once and show that forever.
        </P>
        <P>
          So spidder hands over each prop as a <Strong>getter</Strong>: a small function that returns the current value
          whenever it is called. Here is <C>Badge</C> from the demo below, compiled:
        </P>
        <CodeBlock lang="javascript" title="tasks.js (Badge)" code={badgeJs} mark={[lineOf(badgeJs, "label()")]} />
        <P>
          You don&apos;t need to read JavaScript to follow it. <C>label</C> and <C>done</C> are the getters. The marked line
          is the wire that writes the badge&apos;s text: it calls <C>label()</C> to get the current label each time it
          writes. Because the label is fetched inside the wire, the wire is connected straight to whatever the caller&apos;s
          expression reads.
        </P>
        <P>
          The result: when the caller&apos;s state changes, the badge&apos;s text is written directly. Neither the caller
          nor the badge runs again. The wire simply continues across the component boundary, and{" "}
          <C>spidder explain</C> shows it as <C>→ prop `label` of Badge</C>.
        </P>
      </Part>

      <Part id="hints" kind="concept" title="Type hints are read">
        <P>
          You can write props without hints, but hints help. The compiler uses them in two ways: to apply Python&apos;s
          rules correctly, and to check calls.
        </P>
        <Table
          head={["Hint", "What the compiler does with it"]}
          rows={[
            [<><C key="a">str</C>, <C key="b">int</C>, <C key="c">float</C>, <C key="d">bool</C>, <C key="e">Optional[str]</C></>, "Nothing extra: JavaScript already agrees with Python for these."],
            [<><C key="a">list</C>, <C key="b">list[dict]</C>, <C key="c">dict</C></>, <>Python&apos;s rules: an empty list or dict is false, and <C key="d">==</C> compares by value.</>],
            [<C key="a">Callable[[int], None]</C>, <>A callback that takes exactly one argument. See <A key="b" href={chapterHref("children-callbacks")}>chapter {chapterIndex("children-callbacks") + 1}</A>.</>],
            ["No hint", "Python's rules are applied at run time, to be safe."],
          ]}
        />
        <P>
          <C>str | None</C> means the same as <C>Optional[str]</C>. Without a hint, a default value tells the compiler the
          same thing: <C>names=[]</C> is a list.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a task list from three components">
        <Step n={1} title="Write it">
          <P>
            <C>Tasks</C> owns the list. Each task is a <C>TaskRow</C>, and each row shows a <C>Badge</C>.
          </P>
          <CodeBlock lang="python" title="tasks.py" code={tasks.python} />
          <List>
            <li>
              <C>Badge(label: str, done: bool)</C> chooses between two whole class names, so Tailwind can find them.
            </li>
            <li>
              <C>TaskRow</C> passes values computed from its own <C>task</C> prop down to <C>Badge</C>.
            </li>
            <li>
              <C>Tasks</C> renders one <C>TaskRow</C> per task, keyed by id, and passes <C>on_toggle</C>, a callback.
              Callbacks are the subject of <A href={chapterHref("children-callbacks")}>chapter {chapterIndex("children-callbacks") + 1}</A>; for now, read it
              as &quot;the row asks the list to flip this task&quot;.
            </li>
          </List>
        </Step>
        <Step n={2} title="Try it">
          <LiveExample src="/live/learn/tasks.js" exportName="Tasks" title="tasks.py, compiled and running" />
          <P>
            Toggle a task and the counter goes up by four: the class on the task&apos;s text, the badge&apos;s text, the
            badge&apos;s class, and the task&apos;s text written again with the same words. That last write is a known
            gap: a text wire is written whenever its value changes, even if the text comes out the same. No row is
            rebuilt, and the other rows aren&apos;t touched.
          </P>
        </Step>
        <Step n={3} title="Follow the wires across components">
          <WireMap explain={tasks.explain} />
          <P>Read it from the bottom up, the way a click travels:</P>
          <List ordered>
            <li>
              <C>tasks</C> decides which rows the list has. Toggling replaces one task&apos;s dict, with the same key, so the
              row is kept.
            </li>
            <li>
              The row&apos;s item, <C>task</C>, is passed to <C>TaskRow</C> as its <C>task</C> prop.
            </li>
            <li>
              Inside <C>TaskRow</C>, the <C>task</C> prop writes a class and a text node, and continues into two of{" "}
              <C>Badge</C>&apos;s props.
            </li>
            <li>
              Inside <C>Badge</C>, <C>label</C> writes the text and <C>done</C> writes the class.
            </li>
          </List>
          <P>
            Three components, one chain of wires. At run time the boundaries between components disappear: only the wires
            remain.
          </P>
        </Step>
      </Part>

      <Part id="rows" kind="concept" title="Components as list rows">
        <P>
          A component can be a row, keyed like an element: <C>TaskRow(task, key=task[&quot;id&quot;], ...)</C>. The list
          moves each row as one page element, so a component used as a row must return <Strong>exactly one element</Strong>.
          A component that might return nothing, or a conditional, can&apos;t be a row. The compiler follows what the
          component returns and reports it at the call.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <P>
          Every component in a file is known before any of them is compiled, so each call is checked against the
          component&apos;s signature. These are the compiler&apos;s real messages:
        </P>
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "unknown_prop", label: "An unknown prop", file: "unknown_prop.py", output: unknownProp },
              { id: "missing_prop", label: "A missing prop", file: "missing_prop.py", output: missingProp },
              { id: "too_many_args", label: "Too many positional", file: "too_many_args.py", output: tooMany },
              { id: "prop_type", label: "The wrong type", file: "prop_type.py", output: propType },
              { id: "row_fragment", label: "A row that isn't one element", file: "row_fragment.py", output: rowFragment },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>An unknown prop</Strong> lists the parameters the component does take, so a misspelling is quick to fix.
          </li>
          <li>
            <Strong>Too many positional arguments</Strong> often means a keyword-only parameter: write{" "}
            <C>large=True</C>, not <C>True</C>.
          </li>
          <li>
            <Strong>The wrong type</Strong> is caught when the hint and the value disagree: a list passed to{" "}
            <C>label: str</C>.
          </li>
          <li>
            Also reported: the same prop given twice, and a state value with the same name as a prop.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A parent passes `Badge(f\"Count {count}\")`. When `count` changes, what runs again?",
              options: [
                { text: "The parent's body, then `Badge`'s body" },
                { text: "Only `Badge`'s body" },
                { text: "Nothing re-runs: the badge's text wire is written directly", correct: true },
              ],
              explanation: "The label is passed as a getter, so the badge's text wire reads the parent's `count` itself. No component body runs again.",
            },
            {
              question: "Given `def Badge(label: str, *, large: bool = False)`, which call is valid?",
              options: [
                { text: '`Badge("New", True)`' },
                { text: '`Badge("New", large=True)`', correct: true },
                { text: "`Badge(large=True)`" },
              ],
              explanation: "`large` comes after `*`, so it is keyword-only. `label` has no default, so it can't be left out.",
            },
            {
              question: "Why must a component used as a list row return exactly one element?",
              options: [
                { text: "Because rows need a `className`" },
                { text: "Because the list moves each row as one element on the page", correct: true },
                { text: "Because components can only return one element anywhere" },
              ],
              explanation: "Reordering moves whole rows. A row that could be nothing, or several things, can't be moved as one element.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>Any number of components can live in one file. The page starts with the last one. Use one by calling it, like an element.</>,
            <>
              <Strong>Props</Strong> are parameters: defaults, positional, keyword and keyword-only all work as in Python.
            </>,
            <>Props are passed as getters, so a changing prop&apos;s wire continues into the child. No component re-runs.</>,
            <>Type hints guide Python&apos;s rules, and every call is checked against the signature at compile time.</>,
            <>A component used as a list row must return exactly one element.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
