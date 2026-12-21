import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("computed");

/** The lines of a compiled module that create computed values. */
function computedLines(code: string): string {
  return code
    .split("\n")
    .filter((line) => line.includes("__rt.computed("))
    .map((line) => line.trim())
    .join("\n");
}

export default async function Page() {
  const [cart, prop, below] = await Promise.all([
    readLearnDemo("cart"),
    readError("computed_prop"),
    readError("computed_below"),
  ]);

  return (
    <ChapterLayout
      slug="computed"
      learn={[
        "name a value worked out from state, with a plain assignment",
        "why it stays up to date with no dependency list, like everything else in spidder",
        "the three promises: worked out once per change, before anything shows it, and written only if it changed",
        "what can't be assigned, and why",
      ]}
    >
      <Part id="problem" kind="concept" title="Values worked out from other values">
        <P>
          Almost every real component works something out from its state: a cart&apos;s total, the tasks that match a
          search, whether a form is ready to send. Without a name, the expression has to be repeated everywhere it is
          shown:
        </P>
        <CodeBlock
          lang="python"
          code={`p(f"Total: {sum([i['price'] * i['qty'] for i in items]):.2f}"),
p(f"With tax: {sum([i['price'] * i['qty'] for i in items]) * 1.2:.2f}"),`}
        />
        <P>In spidder, you give it a name, with an ordinary assignment in the component body:</P>
        <CodeBlock
          lang="python"
          code={`total = sum([i["price"] * i["qty"] for i in items])
tax = total * TAX`}
        />
        <Definition term="Computed value">
          A live value worked out from other values, written as a plain assignment in a component. When what it reads
          changes, it is worked out again, and what shows it follows.
        </Definition>
        <P>
          This might look like it breaks the rule from <A href={chapterHref("built-once")}>Built once</A>: the body runs
          once, so wouldn&apos;t <C>total</C> be worked out once and then stay stale? It would, if spidder ran it as plain
          Python. Instead the compiler turns each assignment into a small function and wires it up like everything else:
        </P>
        <CodeBlock lang="javascript" title="cart.js (compiled)" code={computedLines(cart.compiled)} numbers={false} />
        <P>
          <C>__rt.computed</C> is a signal whose value comes from a function. It reads <C>items</C>, so it gets a wire from{" "}
          <C>items</C>, exactly as a text node that shows <C>items</C> would. When <C>items</C> changes, the function runs
          again. <C>tax</C> reads <C>total</C>, so it is wired to <C>total</C>: values can be built from values.
        </P>
        <H3>No dependency list</H3>
        <P>In React, the same thing needs you to list what it depends on:</P>
        <CodeBlock
          lang="tsx"
          title="React"
          code={`const total = useMemo(
  () => items.reduce((sum, i) => sum + i.price * i.qty, 0),
  [items],   // forget items, and total never updates
);`}
        />
        <P>
          spidder reads the dependencies from the code. A computed value can&apos;t forget one, and <C>spidder explain</C>{" "}
          shows every one of them.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a cart with a total">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="cart.py" code={cart.python} />
          <List>
            <li>
              <C>count</C>, <C>total</C> and <C>tax</C> are computed values. <C>tax</C> is computed from <C>total</C>.
            </li>
            <li>
              <C>visible</C> is a computed <Strong>list</Strong>: the items whose name contains the filter text. The list
              shows <C>visible</C>, so typing in the box filters it.
            </li>
            <li>
              The filter box passes the setter directly, <C>on_input=set_query</C>: a setter can go where a callback that
              gives a value goes.
            </li>
            <li>
              The summary line reads <C>count</C>, <C>total</C> and <C>tax</C>, and works out <C>total + tax</C> inline.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Watch the DOM write count in the corner. Click <Strong>+</Strong> on Tea: <Strong>3 writes</Strong>. The summary
            line shows three computed values, yet it is written <Strong>once</Strong>. The other two are Tea&apos;s row:
            its quantity, and its name, which is rewritten with the same text because the row&apos;s item is a new dict
            (spidder doesn&apos;t yet skip text that comes out the same; see the docs&apos;{" "}
            <A href="/docs/limitations">limitations</A>).
          </P>
          <P>
            Then click <Strong>Rename the first item</Strong>: <Strong>2 writes</Strong>, both in that row. <C>items</C>{" "}
            changed, so the totals were worked out again, but they came out the same, so the summary line was{" "}
            <Strong>not touched</Strong>.
          </P>
          <LiveExample src="/live/learn/cart.js" exportName="Cart" title="cart.py, compiled and running" />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={cart.explain} />
          <P>
            Computed values are labelled <Strong>computed</Strong>. <C>items</C> has wires to <C>count</C>, <C>total</C> and{" "}
            <C>visible</C>, and <C>total</C> has one to <C>tax</C>. The page only hears about the end of each chain.
          </P>
        </Step>
      </Part>

      <Part id="promises" kind="concept" title="What a computed value promises">
        <P>A computed value is more than shorthand. Each of these is checked by spidder&apos;s own browser tests:</P>
        <Table
          head={["Promise", "What it means"]}
          rows={[
            [<Strong key="a">Worked out once per change</Strong>, <>When <C key="b">items</C> changes, <C key="c">total</C> runs once, however many places show it.</>],
            [<Strong key="a">Before anything shows it</Strong>, <>A text showing both <C key="b">count</C> and <C key="c">total</C> is written once, with both new values. It is never written with a stale <C key="d">total</C> and then again.</>],
            [<Strong key="a">An equal result writes nothing</Strong>, <>Renaming an item changes <C key="b">items</C> but not <C key="c">total</C>, so what shows the total is not touched. This holds for lists and dicts too.</>],
            [<Strong key="a">Unrelated changes cost nothing</Strong>, <>Typing in the filter doesn&apos;t work out <C key="b">total</C> again: it doesn&apos;t read <C key="c">query</C>.</>],
            [<Strong key="a">It stops with its component</Strong>, "Once the component leaves the page, its computed values are never worked out again."],
          ]}
        />
        <P>
          The first two come from the scheduler you met <A href={chapterHref("under-the-hood")}>under the hood</A>.
          Computed values have their own queue, and it is always emptied first:
        </P>
        <Timeline
          steps={[
            { label: "You click +", body: <>The handler calls <C>set_items(...)</C>. <C>items</C> changes and queues what reads it.</> },
            { label: "Computed values first", body: <><C>count</C>, <C>total</C> and <C>visible</C> are worked out, then <C>tax</C>, because <C>total</C> changed.</> },
            { label: "Then the page", body: <>The summary text runs once, reading all the new values. The row&apos;s quantity is written.</> },
            { label: "Equal results stop", body: <>Had <C>total</C> come out the same, nothing reading it would have run at all.</> },
          ]}
        />
      </Part>

      <Part id="where" kind="concept" title="Where you can use one">
        <List>
          <li>
            <Strong>It can read</Strong> state, props, fetched data, other computed values above it, constants and
            helpers. As in Python, only names defined above it.
          </li>
          <li>
            <Strong>It can be used</Strong> anywhere a value can: text, classes and attributes, conditions, the source of a
            list, props passed to a child, and handlers, which read its current value.
          </li>
          <li>
            <Strong>In child components and rows too.</Strong> <C>cost = item[&quot;price&quot;] * item[&quot;qty&quot;]</C>{" "}
            inside a row component is worked out per row, from its props.
          </li>
          <li>
            <Strong>With a type hint</Strong> if you like: <C>total: float = sum(prices)</C>.
          </li>
        </List>
        <CodeBlock
          lang="python"
          code={`count = len(items)
visible = [t for t in todos if query in t["text"]]
is_valid = len(name.strip()) > 0 and "@" in email
button("Send", disabled=not is_valid)`}
        />
        <Callout kind="note" title="Worked out even when hidden">
          A computed value is recalculated when its inputs change, even if nothing showing it is on the page at that moment.
          That is cheap for the values components compute. For something expensive, call a{" "}
          <A href={chapterHref("python")}>helper</A> only where it is shown.
        </Callout>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "computed_prop", label: "Reusing a prop's name", file: "computed_prop.py", output: prop },
              { id: "computed_below", label: "Using a name too early", file: "computed_below.py", output: below },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Reusing a prop&apos;s name.</Strong> <C>label = label.strip()</C> on a prop is rejected: a prop
            keeps its name, so give the new value its own, <C>clean_label = label.strip()</C>. On state,{" "}
            <C>count = count + 1</C> is rejected too: state only changes through its setter, in a handler. A computed
            value of your own can be set again, <C>total = total * 2</C>, which makes a new value from the old one.
          </li>
          <li>
            <Strong>Order.</Strong> As in Python, a name must be defined above where it is used.
          </li>
          <li>
            <Strong>Storing an element.</Strong> <C>header = h1(title)</C> is rejected. A piece of a view goes in the view,
            or becomes a <A href={chapterHref("props")}>component</A>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "`total = sum(prices)`. `prices` changes. What happens?",
              options: [
                { text: "Nothing: the body ran once, so total is stale" },
                { text: "total is worked out again, and what shows it is written if the result changed", correct: true },
                { text: "The whole component runs again" },
              ],
              explanation: "The assignment is compiled into a computed value wired to prices. No component re-runs.",
            },
            {
              question: "A text shows both `count` and `total`, which both read `items`. You change `items`. How many times is the text written?",
              options: [
                { text: "Twice, once for each value" },
                { text: "Once, after both are worked out", correct: true },
                { text: "It depends on which runs first" },
              ],
              explanation: "Computed values are worked out before anything that shows them, so the text runs once with both new values.",
            },
            {
              question: "You rename an item. `total` comes out the same. Is the text showing it written?",
              options: [
                { text: "Yes, because items changed" },
                { text: "No: an equal result writes nothing", correct: true },
              ],
              explanation: "A computed value that comes out equal doesn't wake what reads it, for numbers, lists and dicts.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              A plain assignment in a component, <C>total = ...</C>, is a <Strong>computed value</Strong>: a live value
              worked out from others.
            </>,
            <>Its dependencies are read from the code. No dependency list, and <C>spidder explain</C> shows them.</>,
            <>Worked out once per change, before anything shows it; an equal result writes nothing.</>,
            <>A computed value reads names above it, and props and state keep their names. Elements go in the view.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
