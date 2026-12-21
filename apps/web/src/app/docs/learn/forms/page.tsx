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

export const metadata = chapterMetadata("forms");

/** The compiled lines that attach a handler, trimmed of indentation. */
function listeners(js: string): string {
  return js
    .split("\n")
    .filter((line) => line.includes("addEventListener"))
    .map((line) => line.trim())
    .join("\n");
}

export default async function Page() {
  const [todos, order, keys, clickValue, divInput] = await Promise.all([
    readLearnDemo("todos"),
    readLearnDemo("order"),
    readLearnDemo("keys"),
    readError("click_value"),
    readError("div_input"),
  ]);

  return (
    <ChapterLayout
      slug="forms"
      learn={[
        "learn what an event value is, and which events give one",
        "read text, ticks, picks, numbers and keys straight into state",
        "build a form that adds tasks on Enter, without the page reloading",
        "use the two new handler shapes: several calls at once, and a call only when a condition holds",
      ]}
    >
      <Part id="value" kind="concept" title="Events that carry a value">
        <P>
          Until now, handlers took no parameters. A click needs none: the only thing it says is &quot;I was
          clicked&quot;. Typing is different. When someone types into a box, the handler needs to know{" "}
          <Strong>what</Strong> they typed.
        </P>
        <P>
          So a handler on a form control may take <Strong>one parameter</Strong>, and spidder hands it the one value that
          event means:
        </P>
        <CodeBlock lang="python" code={`input(value=name, on_input=lambda text: set_name(text))`} />
        <P>
          When all the handler does is hand the value to a setter, pass the setter itself: <C>on_input=set_name</C> means
          the same thing. It works wherever the event gives a value, and on a component&apos;s callback prop that gives one.
        </P>
        <Definition term="Event value">
          What an event means for its element: the text typed, whether a box is ticked, the option picked, the key
          pressed. A handler receives it as its one parameter.
        </Definition>
        <Definition term="Form control">
          An element someone types into or picks from: <C>input</C>, <C>textarea</C> or <C>select</C>.
        </Definition>
        <H3>Which events give what</H3>
        <Table
          head={["Event", "On", "The parameter is"]}
          rows={[
            [<C key="a">on_input</C>, <>a text <C key="b">input</C> or <C key="c">textarea</C></>, <>the text, a <C key="d">str</C>, on every keystroke</>],
            [<C key="a">on_change</C>, <>a <C key="b">select</C></>, <>the <C key="c">value</C> of the option picked, a <C key="d">str</C></>],
            [<C key="a">on_change</C>, "a checkbox or radio", <>whether it is ticked, a <C key="b">bool</C></>],
            [<C key="a">on_input</C>, <>a <C key="b">type=&quot;number&quot;</C> or range input</>, <>a number, or <C key="c">None</C> when the box is empty</>],
            [<><C key="a">on_keydown</C>, <C key="b">on_keyup</C></>, "any element that can have focus", <>the key&apos;s name: <C key="c">&quot;Enter&quot;</C>, <C key="d">&quot;Escape&quot;</C>, <C key="e">&quot;a&quot;</C></>],
          ]}
        />
        <P>
          The parameter can have any name: <C>text</C>, <C>t</C>, <C>ticked</C>. Give it one that says what it holds.
        </P>
        <H3>Why a value, and not an event object</H3>
        <P>
          In React, a handler gets an event object and you dig the value out of it: <C>e.target.value</C> for text, but{" "}
          <C>e.target.checked</C> for a checkbox. That is three ideas (event, target, which property) for the one thing
          you want, and the property changes with the kind of input.
        </P>
        <P>
          The compiler knows which event each handler is attached to, so it can hand over the right value directly. Your
          Python never touches a browser object.
        </P>
      </Part>

      <Part id="loop" kind="concept" title="The loop: state into the field, the field into state">
        <P>
          A form control in spidder is wired in both directions. <C>value=text</C> is a wire from state to the field (
          <A href={chapterHref("attributes")}>chapter {chapterIndex("attributes") + 1}</A>), and <C>on_input</C> carries
          the field back into state:
        </P>
        <Timeline
          steps={[
            { label: "You type a letter", body: <>The browser fires <C>input</C> on the field.</> },
            { label: "The handler runs", body: <>It receives the whole text so far and calls <C>set_text</C> with it.</> },
            { label: "The value changes", body: <><C>text</C> now holds what is in the box.</> },
            { label: "Its wires write", body: <>Everything that shows <C>text</C> updates. The field itself already shows it, so nothing is written there.</> },
          ]}
        />
        <P>
          Because the field shows state, setting state also changes the field. <C>set_text(&quot;&quot;)</C> empties the
          box, even after someone has typed in it. That is how a form clears itself after it is submitted.
        </P>
      </Part>

      <Part id="shapes" kind="concept" title="Doing more than one thing">
        <P>
          Adding a task means two changes: add the text to the list, then empty the box. A handler is still one
          expression, so two forms of body cover it:
        </P>
        <Table
          head={["You write", "It means"]}
          rows={[
            [<C key="a">lambda: (add(), set_text(&quot;&quot;))</C>, "both calls, in order"],
            [<C key="b">lambda: add() if text else None</C>, <>the call only if <C key="c">text</C> is truthy</>],
            [<C key="d">lambda key: submit() if key == &quot;Enter&quot; else clear()</C>, "one call or the other"],
          ]}
        />
        <P>
          The calls in a tuple are applied together: each value&apos;s wires write once, after the handler, not once per
          call. They also combine: <C>lambda: (a(), b()) if ok else None</C> makes both calls, only when <C>ok</C> holds.
        </P>
      </Part>

      <Part id="todos" kind="build" title="Build a task list with a form">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="todos.py" code={todos.python} />
          <List>
            <li>
              <C>on_input=lambda t: set_text(t)</C> keeps <C>text</C> equal to what is in the box, on every keystroke.
            </li>
            <li>
              <C>form(on_submit=...)</C> runs when the form is submitted: by pressing Enter in the field, or by clicking
              the button, because it has <C>type=&quot;submit&quot;</C>.
            </li>
            <li>
              The submit handler is a tuple inside a conditional: if anything was typed, add it to the list and empty the
              box; otherwise do nothing.
            </li>
            <li>
              <C>disabled=not text</C> turns the Add button off while the box is empty.
            </li>
          </List>
        </Step>
        <Step n={2} title="Try it">
          <P>
            Type a task and press Enter. Watch the line below the box follow every keystroke, and the button come alive
            once there is something to add.
          </P>
          <LiveExample src="/live/learn/todos.js" exportName="Todos" title="todos.py, compiled and running" />
        </Step>
        <Step n={3} title="Notice what didn't happen">
          <P>
            Pressing Enter in a form normally makes the browser <Strong>reload the page</Strong>, sending the form to a
            server. That is a surprise to anyone who hasn&apos;t written HTML forms, and it would throw your state away.
            spidder stops it: submitting a form runs your handler and nothing else. Here is the compiled handler:
          </P>
          <CodeBlock lang="javascript" title="todos.js (the handlers)" code={listeners(todos.compiled)} />
          <P>
            <C>__e.preventDefault()</C> is the browser&apos;s &quot;don&apos;t do your usual thing&quot;. Then comes your
            conditional and your tuple, almost word for word. The <C>input</C> handler shows how the event value
            arrives: <C>__rt.value(__e)</C> takes the right value out of the event and names it <C>t</C>, as you did.
          </P>
        </Step>
        <Step n={4} title="See the wires">
          <WireMap explain={todos.explain} />
          <P>
            <C>text</C> has three wires: the field&apos;s <C>value</C>, the button&apos;s <C>disabled</C>, and the line
            of text. The handlers aren&apos;t wires: they change values, and the values&apos; wires write the page.
          </P>
        </Step>
      </Part>

      <Part id="controls" kind="build" title="Every kind of control">
        <Step n={1} title="Write it">
          <P>One more demo, with a select, a number box, a checkbox and a textarea:</P>
          <CodeBlock lang="python" title="order.py" code={order.python} />
          <List>
            <li>
              The select&apos;s handler gets the picked option&apos;s <C>value</C>: <C>&quot;S&quot;</C>, not{" "}
              <C>&quot;Small&quot;</C>.
            </li>
            <li>
              The number box gives a number, or <C>None</C> when it is empty. The summary line checks for that with{" "}
              <C>qty is None</C>.
            </li>
            <li>The checkbox gives <C>True</C> or <C>False</C>, which goes straight into <C>gift</C>.</li>
          </List>
        </Step>
        <Step n={2} title="Try it">
          <P>Pick a size, change the quantity, tick gift wrap, write a note. Then empty the quantity box.</P>
          <LiveExample src="/live/learn/order.js" exportName="Order" title="order.py, compiled and running" />
        </Step>
      </Part>

      <Part id="keys" kind="build" title="Keys">
        <P>
          <C>on_keydown</C> gives the name of the key. This field remembers the last key you pressed, and clears itself on
          Escape:
        </P>
        <CodeBlock lang="python" title="keys.py" code={keys.python} />
        <LiveExample src="/live/learn/keys.js" exportName="Keys" title="keys.py, compiled and running" />
        <P>
          The handler is a conditional with a real <C>else</C>: Escape empties the field, and any other key is recorded.
          Key names are the browser&apos;s own: <C>&quot;Enter&quot;</C>, <C>&quot;Escape&quot;</C>,{" "}
          <C>&quot;ArrowUp&quot;</C>, <C>&quot;Backspace&quot;</C>, and the character itself for letters.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "click_value", label: "A click handler with a parameter", file: "click_value.py", output: clickValue },
              { id: "div_input", label: "Typing into a div", file: "div_input.py", output: divInput },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>A parameter on a click handler.</Strong> A click gives no value, so <C>lambda e: ...</C> is rejected,
            and the message lists the events that do give one.
          </li>
          <li>
            <Strong>A value event on the wrong element.</Strong> <C>on_input</C> and <C>on_change</C> belong on form
            controls, because only those have something typed or picked.
          </li>
          <li>
            <Strong>An unsupported string method.</Strong> Common ones like <C>t.strip()</C> and <C>t.upper()</C> work
            (see <A href={chapterHref("python")}>Everyday Python</A>); for anything else, the error lists what is
            supported.
          </li>
        </List>
        <Callout kind="note" title="What isn't covered">
          Event values cover forms, and files picked or dropped on the page (see{" "}
          <A href={chapterHref("uploads")}>Files and uploads</A>). There is no mouse position, no dragging elements to
          reorder them, and no way to stop an event from reaching the elements around it.
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "What does `t` hold in `input(type=\"checkbox\", on_change=lambda t: set_ok(t))`?",
              options: [
                { text: "The text next to the checkbox" },
                { text: "`True` or `False`: whether it is ticked", correct: true },
                { text: "The browser's event object" },
              ],
              explanation: "On a checkbox, `on_change` gives whether it is ticked. On a text input it would give the text.",
            },
            {
              question: "Someone presses Enter in a spidder form. What happens?",
              options: [
                { text: "The page reloads, as in a plain HTML form" },
                { text: "Your `on_submit` handler runs, and the page doesn't reload", correct: true },
                { text: "Nothing, unless the button is clicked" },
              ],
              explanation: "spidder stops the browser's default reload, so submitting only runs your handler.",
            },
            {
              question: "How do you add the typed text to a list and empty the box in one handler?",
              options: [
                { text: "Two handlers on the same event" },
                { text: '`lambda: (set_todos(todos + [text]), set_text(""))`', correct: true },
                { text: "`todos.append(text)`, then clear the box" },
              ],
              explanation: "A tuple runs its calls in order, and their wires write once, after the handler. `append` would change the list in place.",
            },
            {
              question: "A number input is emptied. What does its handler receive?",
              options: [{ text: "`0`" }, { text: '`""`' }, { text: "`None`", correct: true }],
              explanation: "An empty number box has no number, so the value is `None`. Check for it with `qty is None`.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              A handler on a form control may take one parameter: the <Strong>event value</Strong>. Text for{" "}
              <C>on_input</C>, a bool for a checkbox, the option for a select, a number or <C>None</C> for a number box,
              the key&apos;s name for <C>on_keydown</C>.
            </>,
            <>
              <C>value=</C> and <C>checked=</C> wire state into the field; the handler carries it back. Setting state
              resets the field.
            </>,
            <>Submitting a form runs <C>on_submit</C> and never reloads the page.</>,
            <>A handler body can be a tuple of calls, a conditional, or both.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
