import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("conditionals");

export default async function Page() {
  const [toggle, statementIf] = await Promise.all([readLearnDemo("toggle"), readError("statement_if")]);

  return (
    <ChapterLayout
      slug="conditionals"
      learn={[
        "show one thing or another with Python's conditional expression, and nothing else",
        "learn what a branch is, and why only the condition's truth is tracked",
        "see what happens to a part of the page while it is hidden, and when it goes away",
        "build an answer that opens and closes, and follow every click through its wires",
      ]}
    >
      <Part id="expression" kind="concept" title="One way to branch: the conditional expression">
        <P>
          So far every element you wrote was always on the page. Real interfaces show different things at different
          times: details that open, a warning that appears, a message when a list is empty. In spidder you branch with
          the conditional expression Python already has:
        </P>
        <CodeBlock
          lang="python"
          code={`div(
    p("Details") if is_open else p("Hidden"),          # one element or another
    span("Too many clicks") if count >= 3 else None,   # an element or nothing
    button("Hide" if is_open else "Show"),             # just the text changes
)`}
        />
        <P>
          Read it the way you read any Python: <C>a if condition else b</C> gives <C>a</C> when the condition is true and{" "}
          <C>b</C> otherwise. You can put it anywhere a child goes. There is no special <C>show()</C> function or
          template syntax to learn.
        </P>
        <H3>
          <C>else None</C> means &quot;nothing&quot;
        </H3>
        <P>
          A child that is <C>None</C> renders nothing at all: no element, no empty text. So{" "}
          <C>span(&quot;Too many clicks&quot;) if count &gt;= 3 else None</C> reads as &quot;show the warning, or
          nothing&quot;. Python requires the <C>else</C>, so you always say what happens in both cases.
        </P>
        <H3>
          Why not return from an <C>if</C>?
        </H3>
        <P>
          You might reach for an <C>if</C> statement that returns one view or the other. The compiler refuses it:
        </P>
        <div className="my-6">
          <ErrorTerminal errors={[{ id: "statement_if", label: "Returning from an if", file: "statement_if.py", output: statementIf }]} />
        </div>
        <P>
          The reason is the idea from <A href={chapterHref("built-once")}>chapter {chapterIndex("built-once") + 1}</A>: the component body runs once, and returns its
          view once. A <C>return</C> inside an <C>if</C> would choose the view that one time, with whatever{" "}
          <C>is_open</C> was at the start, and never look again. A conditional <em>expression</em> is part of the view,
          so the compiler can turn it into something that keeps watching the condition.
        </P>
        <P>
          An <C>if</C> that only works out a <Strong>value</Strong> is fine, because the compiler can run it again:
        </P>
        <CodeBlock
          lang="python"
          code={`label = "Closed"
if is_open:
    label = "Open"
return div(p(label))`}
        />
        <P>
          <C>label</C> becomes a <A href={chapterHref("computed")}>computed value</A>, worked out again whenever{" "}
          <C>is_open</C> changes. For a choice between two pieces of the page, the expression in the view is still the way
          to write it.
        </P>
      </Part>

      <Part id="branch" kind="concept" title="Branches, and what is tracked">
        <Definition term="Branch">
          One side of a conditional: the part of the page that shows when the condition is true, or the part that shows
          when it is false. A conditional always shows exactly one of its two branches.
        </Definition>
        <P>
          A conditional is a live thing in its own right. Its condition reads live values, so the compiler gives it a
          wire. In <C>spidder explain</C> this wire reads <Strong>&quot;whether &lt;div&gt; or &lt;p&gt; shows&quot;</Strong>.
          When a value the condition reads changes, the condition is checked again.
        </P>
        <H3>Only true or false matters</H3>
        <P>
          The condition is checked again, but the page only changes when its answer flips. Take{" "}
          <C>span(&quot;Too many clicks&quot;) if count &gt;= 3 else None</C>:
        </P>
        <Table
          head={["count changes", "count >= 3", "What happens on the page"]}
          rows={[
            ["2 → 3", "False → True", "The span is built and shown"],
            ["3 → 4", "True → True", "Nothing. The span stays exactly as it is."],
            ["4 → 0", "True → False", "The span is removed"],
          ]}
        />
        <P>
          This is what the &quot;truthiness&quot; in the vocabulary means: the conditional tracks whether its condition
          counts as true, not the exact value. Going from 3 to 4 costs a quick re-check and no work on the page.
        </P>
        <H3>Python&apos;s idea of true</H3>
        <P>
          Conditions follow Python&apos;s rules, even where JavaScript&apos;s differ. An empty list or dict is false, so
          this works the way you expect:
        </P>
        <CodeBlock lang="python" code={`p("Nothing to buy.") if not items else ul([li(i) for i in items])`} />
        <P>
          In JavaScript an empty list counts as true, and the same check would be wrong. The compiler knows{" "}
          <C>items</C> is a list from its <C>state([])</C>, and keeps Python&apos;s meaning.
        </P>
      </Part>

      <Part id="hidden" kind="concept" title="What happens to the hidden branch">
        <P>Two rules decide what a hidden branch costs. Both follow from &quot;built once&quot;.</P>
        <List>
          <li>
            <Strong>A hidden branch is never built.</Strong> If the details start closed, the elements inside them do not
            exist yet. Nothing is made until the first time they are shown.
          </li>
          <li>
            <Strong>A removed branch is disposed.</Strong> When the condition flips, the branch that was showing is taken
            off the page, and its wires stop. While it is gone, changes to the values it read write nothing at all.
          </li>
        </List>
        <P>
          When a branch comes back, it is built again, fresh, from the current values. That is why{" "}
          <C>spidder explain</C> qualifies some wires with <Strong>&quot;(while &lt;div&gt; shows)&quot;</Strong>: those
          wires exist only while their branch is on the page.
        </P>
        <Callout kind="note" title="State is not lost">
          Disposing a branch removes its elements and wires. It does not touch the component&apos;s state. A value
          declared with <C>state(...)</C> keeps its value while a branch that shows it is hidden, and the branch shows the
          current value when it comes back.
        </Callout>
        <H3>When only the text differs</H3>
        <P>
          In <C>button(&quot;Hide&quot; if is_open else &quot;Show&quot;)</C> both sides are plain text. Nothing needs to
          be swapped, so the compiler does not make a branch: it makes one text node and one text wire, and rewrites the
          words. The button itself is never rebuilt.
        </P>
        <H3>Branches nest</H3>
        <P>A branch can hold any view, including another conditional or a list:</P>
        <CodeBlock lang="python" code={`(p("Inner A") if inner else p("Inner B")) if outer else None`} />
        <P>
          When <C>outer</C> turns false, the whole inner conditional goes with it, whichever side it was showing.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build an answer that opens and closes">
        <Step n={1} title="Write it">
          <P>
            Create <C>toggle.py</C>. A button opens an answer; inside the answer, a second button counts how often you
            read it; after three reads a note appears.
          </P>
          <CodeBlock lang="python" title="toggle.py" code={toggle.python} />
          <List>
            <li>
              The button&apos;s label is a text-only conditional: one node, rewritten.
            </li>
            <li>
              The answer is a real branch: a <C>div</C> when open, a <C>p</C> when closed.
            </li>
            <li>
              The note is &quot;an element or nothing&quot;, with <C>else None</C>.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <CodeBlock lang="bash" title="Terminal" code={`spidder dev toggle.py`} />
        </Step>
        <Step n={3} title="Try it">
          <LiveExample src="/live/learn/toggle.js" exportName="Faq" title="toggle.py, compiled and running" />
          <P>Open it, press &quot;I read it&quot; three times, then close it and open it again.</P>
        </Step>
        <Step n={4} title="Read its wires">
          <WireMap explain={toggle.explain} />
          <P>
            <C>is_open</C> has two wires: the button&apos;s text, and which of the <C>div</C> or the <C>p</C> shows.{" "}
            <C>reads</C> writes the count inside the answer, but only <Strong>while &lt;div&gt; shows</Strong>, and it
            decides whether the note shows.
          </P>
        </Step>
        <Step n={5} title="Follow the clicks">
          <Timeline
            steps={[
              {
                label: "The page is built",
                body: (
                  <>
                    <C>is_open</C> is false, so only the closed <C>p</C> is built. The answer&apos;s elements don&apos;t
                    exist yet. <C>reads</C> is 0, so the note is nothing.
                  </>
                ),
              },
              {
                label: "You open the answer",
                body: (
                  <>
                    <C>is_open</C> becomes true. Its two wires are written: the button&apos;s text changes, and the branch
                    swaps the <C>p</C> for a freshly built <C>div</C>. Building the <C>div</C> creates the wire that writes
                    &quot;Read 0 times&quot;.
                  </>
                ),
              },
              {
                label: "You press “I read it” three times",
                body: (
                  <>
                    Each press writes one text node, the count. On the third, <C>reads &gt;= 3</C> becomes true and the
                    note is built.
                  </>
                ),
              },
              {
                label: "You close it",
                body: (
                  <>
                    The <C>div</C> is disposed: its elements leave the page and its &quot;Read 3 times&quot; wire stops.
                    The closed <C>p</C> is built again. The note stays, because it is outside the branch and{" "}
                    <C>reads</C> is still 3.
                  </>
                ),
              },
              {
                label: "You open it again",
                body: (
                  <>
                    A new <C>div</C> is built from the current values, so it says &quot;Read 3 times&quot; straight away.
                    The state was never lost.
                  </>
                ),
              },
            ]}
          />
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <List>
          <li>
            <Strong>Returning from an <C>if</C>.</Strong> Rejected, as shown above. Return one view, with the choice
            inside it: <C>a if condition else b</C>.
          </li>
          <li>
            <Strong>Leaving out <C>else</C>.</Strong> That is a Python syntax error, not a spidder rule. Write{" "}
            <C>else None</C> when you want nothing.
          </li>
          <li>
            <Strong>Expecting a hidden branch to keep updating.</Strong> It doesn&apos;t, and it doesn&apos;t need to: it
            is rebuilt from the current values when it shows again.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "`span(\"Warning\") if count >= 3 else None` is showing, and `count` goes from 5 to 6. What happens on the page?",
              options: [
                { text: "The span is removed and built again" },
                { text: "Nothing: the condition is still true", correct: true },
                { text: "The span's text is rewritten" },
              ],
              explanation: "The conditional only acts when its condition flips between true and false. 5 and 6 are both `>= 3`.",
            },
            {
              question: "The answer in `toggle.py` starts closed. When is its `div` built?",
              options: [
                { text: "When the page is built, then hidden" },
                { text: "The first time it is opened", correct: true },
                { text: "Every time `reads` changes" },
              ],
              explanation: "A hidden branch is never built. It is built when its condition first makes it show, and built again each time it comes back.",
            },
            {
              question: "What does `p(\"Empty\") if not items else ul(...)` show when `items` is `[]`?",
              options: [
                { text: "The `ul`, because a list counts as true in JavaScript" },
                { text: "The `p`, because an empty list is false, as in Python", correct: true },
                { text: "Both" },
              ],
              explanation: "spidder keeps Python's truthiness: an empty list is false, so `not items` is true.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              Branch with <C>a if condition else b</C>, anywhere a child goes. <C>else None</C> shows nothing.
            </>,
            <>
              A <Strong>branch</Strong> is one side of a conditional. Its wire decides which side shows, and acts only when
              the condition&apos;s truth flips.
            </>,
            <>A hidden branch is never built; a removed branch is disposed and its wires stop. State survives either way.</>,
            <>When both sides are text, one text node is rewritten instead.</>,
            <>
              In <C>spidder explain</C>, &quot;(while &lt;div&gt; shows)&quot; marks wires that live inside a branch.
            </>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
