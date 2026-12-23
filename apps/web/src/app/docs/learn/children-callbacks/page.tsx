import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("children-callbacks");

export default async function Page() {
  const [slots, elementProp, callbackArity, libArity] = await Promise.all([
    readLearnDemo("slots"),
    readError("element_prop"),
    readError("callback_arity"),
    readError("lib_arity"),
  ]);

  return (
    <ChapterLayout
      slug="children-callbacks"
      learn={[
        "write a component that wraps whatever the caller puts inside it",
        "learn when children are built, and what happens to them when hidden",
        "let a child tell its parent that something happened, with a callback",
        "follow a click from a child component up to the state that changes",
      ]}
    >
      <Part id="children" kind="concept" title="Children: a component that wraps things">
        <P>
          Props carry values: a label, a number, a task. Sometimes a component needs to carry <Strong>elements</Strong>{" "}
          instead. A card with a title and a border should be able to hold anything: a paragraph, a list, a row of
          buttons. The caller decides what goes inside, and the card decides where it goes.
        </P>
        <Definition term="Children">
          The elements a caller passes in, straight in the brackets after the props, as an element takes them. The
          component takes them with a <C>*children</C> parameter, and places them wherever it likes in its view.
        </Definition>
        <CodeBlock
          lang="python"
          code={`@component
def Card(title: str, *children):
    return div(
        h3(title),
        div(children, className="mt-3"),     # whatever the caller passed goes here
        className="rounded-2xl border p-5",
    )


Card(
    "Counter",
    p(f"Clicked {count} times"),
    button("+1", on_click=lambda: set_count(count + 1)),
)`}
        />
        <P>
          The <C>*</C> takes every positional argument after the props, as in Python. A parameter named{" "}
          <C>children</C> holds elements too, passed by name: <C>{'Card("Counter", children=[...])'}</C>, with{" "}
          <C>def Card(title: str, children=None)</C>. Only these two hold elements as they are. (A component that needs
          different elements for each of its rows, such as a button per row, takes a lambda that builds them instead:{" "}
          <A href={chapterHref("builders")}>chapter {chapterIndex("builders") + 1}</A>.)
        </P>

        <H3>When are children built?</H3>
        <P>
          Children are built <Strong>where the component places them</Strong>, not where the caller writes them. That
          sounds like a detail, but it has two useful results:
        </P>
        <List>
          <li>
            <Strong>Hidden children cost nothing.</Strong> If a component shows <C>children</C> only under a condition,
            they are never built while hidden. When hidden again, they are disposed: their wires stop, exactly like a
            branch in <A href={chapterHref("conditionals")}>chapter {chapterIndex("conditionals") + 1}</A>.
          </li>
          <li>
            <Strong>They still belong to the caller.</Strong> In the example above, <C>p(f&quot;Clicked {"{count}"} times&quot;)</C>{" "}
            reads the caller&apos;s <C>count</C>. When it changes, that text is written in place, inside the card. The card
            never runs again.
          </li>
        </List>
        <CodeBlock
          lang="python"
          code={`@component
def Collapsible(title: str, *children):
    open_, set_open = state(False)
    return div(
        button(title, on_click=lambda: set_open(not open_)),
        children if open_ else None,          # not built until opened
    )`}
        />
        <Callout kind="note">
          Called with no children, <C>children</C> is empty, and nothing is shown.
        </Callout>
      </Part>

      <Part id="callbacks" kind="concept" title="Callbacks: a child tells its parent">
        <P>
          Data flows <Strong>down</Strong>: a parent passes props to its children. But clicks happen down there too. A
          button inside a row is clicked, and the list, which lives in the parent, has to change. The child
          can&apos;t change the parent&apos;s state itself; it doesn&apos;t own it. Instead, the parent hands the child a
          function to call.
        </P>
        <Definition term="Callback">
          A function a parent passes to a child, so the child can report that something happened. A parameter is a
          callback when its name starts with <C>on_</C> or its hint is <C>Callable</C>.
        </Definition>
        <CodeBlock
          lang="python"
          code={`@component
def Swatch(name: str, on_pick: Callable[[str], None]):
    return button(name, on_click=lambda: on_pick(name))   # the child reports


@component
def Studio():
    color, set_color = state("red")
    return Swatch("green", on_pick=lambda c: set_color(c))  # the parent decides`}
        />
        <List>
          <li>
            The caller passes a <C>lambda</C>. Unlike an element&apos;s handler, it can take parameters: here{" "}
            <C>c</C> receives the swatch&apos;s name.
          </li>
          <li>
            <C>Callable[[str], None]</C> says the callback takes one argument. Calling it with a different number is a
            compile error.
          </li>
          <li>
            A component can pass a callback it received straight on: <C>Picker(on_pick=on_pick)</C>.
          </li>
          <li>
            State read inside a callback is read when it is called, so it always sees the current value.
          </li>
        </List>
        <H3>Forwarding a callback to an element</H3>
        <P>
          A callback can be handed to an element directly: <C>button(&quot;Close&quot;, on_click=on_close)</C>. The
          browser&apos;s event object is <Strong>not</Strong> passed to it; event objects aren&apos;t supported yet. An
          optional callback works too:
        </P>
        <CodeBlock
          lang="python"
          code={`@component
def Dialog(title: str, *children, on_close: Optional[Callable[[], None]] = None):
    return div(h3(title), children, button("Close", on_click=on_close))


Dialog("Saved")                                   # on_close is None: the button does nothing
Dialog("Saved", on_close=lambda: set_open(False))`}
        />
        <P>
          <C>Optional[Callable[...]]</C> and <C>Callable[...] | None</C> are both read as callbacks. Left as{" "}
          <C>None</C>, a forwarded callback means &quot;no handler&quot;.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a colour picker">
        <Step n={1} title="Write it">
          <P>
            Three components. <C>Card</C> wraps content with <C>children</C>. <C>Swatch</C> is a button that reports its
            name through <C>on_pick</C>. <C>Studio</C> owns the colour and puts everything inside a card.
          </P>
          <CodeBlock lang="python" title="slots.py" code={slots.python} />
        </Step>
        <Step n={2} title="Try it">
          <LiveExample src="/live/learn/slots.js" exportName="Studio" title="slots.py, compiled and running" />
          <P>
            Pick a new colour: two writes, the dot&apos;s class and the sentence. Pick the colour you already have:
            nothing at all. Setting state to the value it already holds is not a change, so no wire runs.
          </P>
        </Step>
        <Step n={3} title="Follow one click">
          <Timeline
            steps={[
              { label: "You click “green”", body: <>The button inside the green <C>Swatch</C> runs its handler.</> },
              {
                label: "The child reports",
                body: (
                  <>
                    The handler calls <C>on_pick(name)</C>, with <C>name</C> = <C>&quot;green&quot;</C>.
                  </>
                ),
              },
              {
                label: "The parent decides",
                body: (
                  <>
                    <C>on_pick</C> is <C>Studio</C>&apos;s <C>lambda c: set_color(c)</C>, so <C>set_color(&quot;green&quot;)</C>{" "}
                    runs.
                  </>
                ),
              },
              {
                label: "The wires are written",
                body: (
                  <>
                    <C>color</C> has two wires: the dot&apos;s class and the sentence. Both are inside the card&apos;s
                    children, and both are written in place. No component runs again.
                  </>
                ),
              },
            ]}
          />
        </Step>
        <Step n={4} title="Read the wires">
          <WireMap explain={slots.explain} />
          <P>
            Look at <C>color</C>: its wires are marked <C>(inside Card&apos;s children)</C>. The elements were written by{" "}
            <C>Studio</C>, so <C>Studio</C>&apos;s state drives them, but they sit inside the card. That is &quot;children
            still belong to the caller&quot;, printed by the compiler.
          </P>
          <P>
            The callbacks have no wires at all: a callback writes nothing on the page. It only carries a message up to the
            state that does.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "element_prop", label: "Elements in a value prop", file: "element_prop.py", output: elementProp },
              { id: "callback_arity", label: "A callback's arguments", file: "callback_arity.py", output: callbackArity },
              { id: "lib_arity", label: "A callback that ignores its value", file: "lib_arity.py", output: libArity },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Elements passed to a value prop.</Strong> Only <C>*children</C> or <C>children</C> holds elements as
            they are. Take them there, or pass a value instead. For elements built per row, see{" "}
            <A href={chapterHref("builders")}>Props that build elements</A>.
          </li>
          <li>
            <Strong>The wrong number of arguments.</Strong> The callback&apos;s hint says how many it takes; the call must
            match.
          </li>
          <li>
            <Strong>A callback that ignores its value.</Strong> <C>TextField</C> from the component library declares{" "}
            <C>on_input: Callable[[str], None]</C>, so its handler must take the text: <C>lambda text: ...</C>. The same
            check applies to components you write.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A `Card` shows `children` only while it is open. While it is closed, what happens to the children?",
              options: [
                { text: "They are built but hidden with CSS" },
                { text: "They are not built at all", correct: true },
                { text: "They are built and keep updating in the background" },
              ],
              explanation: "Children are built where the component places them, so a hidden slot is never built, and is disposed when hidden again.",
            },
            {
              question: "A row needs the list in its parent to change. How does it make that happen?",
              options: [
                { text: "It calls the parent's setter directly" },
                { text: "It calls a callback the parent passed to it", correct: true },
                { text: "It changes its own `task` prop" },
              ],
              explanation: "The parent owns the state. It passes a callback down, and the child calls it to report what happened.",
            },
            {
              question: "Text passed in `children` reads the caller's `count`. When `count` changes, what runs?",
              options: [
                { text: "The card's body runs again" },
                { text: "The caller's body runs again" },
                { text: "Nothing re-runs: that text node is written in place", correct: true },
              ],
              explanation: "The text's wire belongs to the caller's `count`. It is written directly, inside the card.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <Strong>Children</Strong>: a <C>*children</C> parameter holds the elements passed after the props. They are
              built where the component places them, and still read the caller&apos;s state.
            </>,
            <>Hidden children are never built, and are disposed when hidden again.</>,
            <>
              <Strong>Callbacks</Strong>: parameters named <C>on_*</C> or hinted <C>Callable</C>. The caller passes a
              lambda; the child calls it to report.
            </>,
            <>Data flows down as props; events flow up as callbacks. The parent owns the state.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
