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

export const metadata = chapterMetadata("step-by-step");

/** A function of the compiled component, from its first line to its closing brace, unindented. */
function compiledFunction(code: string, name: string): string {
  const lines = code.split("\n");
  const start = lines.findIndex((line) => line.trim().startsWith(`function ${name}(`));
  if (start < 0) return `// ${name} not found`;
  const indent = lines[start].match(/^\s*/)![0];
  const end = lines.findIndex((line, i) => i > start && line === `${indent}}`);
  return lines
    .slice(start, end + 1)
    .map((line) => line.slice(indent.length))
    .join("\n");
}

/** The compiled lines that make the computed values whose names start with one of these. */
function computedOf(code: string, names: string[]): string {
  return code
    .split("\n")
    .filter((line) => names.some((name) => new RegExp(`^\\s*const ${name.replace("$", "\\$")}(\\$\\d+)? = __rt\\.computed`).test(line)))
    .map((line) => line.trim())
    .join("\n");
}

export default async function Page() {
  const [checkout, unset, forElements, handlerInView, reassign, returnIf] = await Promise.all([
    readLearnDemo("checkout"),
    readError("body_unset"),
    readError("body_for_elements"),
    readError("body_handler_in_view"),
    readError("reassign_state"),
    readError("statement_if"),
  ]);

  return (
    <ChapterLayout
      slug="step-by-step"
      learn={[
        "work a value out with if, for, while, try and match, right in a component's body",
        "what a block becomes when it compiles, and why it still updates only what changed",
        "write functions of a component's own: handlers that change state, and helpers the view calls",
        "the few rules that keep the body a description of the page",
      ]}
    >
      <Part id="problem" kind="concept" title="When one expression isn't enough">
        <P>
          In <A href={chapterHref("computed")}>Computed values</A> each value was one expression:{" "}
          <C>total = sum(...)</C>. Real rules rarely fit on one line. Shipping is free above 50, unless you pick express,
          and heavy items cost extra. As one expression, that becomes a puzzle:
        </P>
        <CodeBlock
          lang="python"
          code={`shipping = (0 if subtotal >= 50 else 4.99) + (9 if express else 0) + 2 * sum([i["qty"] for i in items if i["heavy"]])`}
        />
        <P>
          You could move it into a <A href={chapterHref("helpers")}>helper</A>, and for logic you reuse, you should. But a
          rule that belongs to one component reads best where it is used, written the way you would write it anywhere
          else in Python:
        </P>
        <CodeBlock
          lang="python"
          code={`shipping = 0 if subtotal >= 50 else 4.99
if express:
    shipping += 9
shipping += 2 * heavy`}
        />
        <P>
          From spidder 0.19.0, a component&apos;s body takes the statements a helper takes: <C>if</C>, <C>elif</C> and{" "}
          <C>else</C>; <C>for</C> and <C>while</C>, with <C>break</C> and <C>continue</C>; <C>try</C> and{" "}
          <C>except</C>; <C>match</C>; <C>+=</C> and the other augmented assignments; a name set again; unpacking; and
          changes to a list or dict the body made itself.
        </P>
      </Part>

      <Part id="blocks" kind="concept" title="A block is one computed value">
        <P>
          This seems to clash with <A href={chapterHref("built-once")}>Built once</A>: the body runs once, so a loop in it
          would run once and its total would never change. It would, if spidder ran the body as plain Python. Instead,
          the compiler turns each block into a function and makes the names it sets into computed values.
        </P>
        <Definition term="Block">
          A statement that contains others, such as an <C>if</C>, a <C>for</C> or a <C>match</C>, together with the
          starting values set just above it. In a component, a block compiles to one computed value that gives every
          name the block sets.
        </Definition>
        <P>Here is the loop that adds up a cart, and what it compiles to:</P>
        <CodeBlock
          lang="python"
          code={`subtotal = 0
heavy = 0
for item in items:
    subtotal += item["price"] * item["qty"]
    if item["heavy"]:
        heavy += item["qty"]`}
        />
        <CodeBlock lang="javascript" title="checkout.js (compiled)" code={compiledFunction(checkout.compiled, "$block1")} />
        <CodeBlock lang="javascript" code={computedOf(checkout.compiled, ["$values1", "subtotal", "heavy"])} numbers={false} />
        <List>
          <li>
            The block is a plain function. Inside it, <C>subtotal</C> and <C>heavy</C> are ordinary variables, so the loop
            runs exactly as Python&apos;s does.
          </li>
          <li>
            It returns every name it set, and <C>$values1</C> is a computed value holding them. <C>subtotal$2</C> and{" "}
            <C>heavy$2</C> each take one. The rest of the component reads those.
          </li>
          <li>
            The function reads <C>items</C>, so <C>$values1</C> is wired to <C>items</C>. Change the cart and the loop runs
            again, once. Change anything else and it doesn&apos;t run at all.
          </li>
          <li>
            The first <C>subtotal = 0</C> and <C>heavy = 0</C> are also made as values of their own, but nothing reads
            them. <C>spidder explain</C> notes each as &quot;set again before anything reads it&quot;.
          </li>
        </List>
        <H3>A name set again is a new value</H3>
        <P>
          Outside a block, each assignment to the same name makes the next value in a chain. The three lines that set{" "}
          <C>shipping</C> compile to three computed values, each built from the one before:
        </P>
        <CodeBlock lang="javascript" code={computedOf(checkout.compiled, ["shipping"])} numbers={false} />
        <P>
          The <C>if express:</C> in the middle is a block too: <C>$block3</C> takes the shipping so far and gives it back,
          plus 9 when express is ticked. The view reads the last <C>shipping</C>, as Python would.
        </P>
        <Timeline
          steps={[
            { label: "You tick Express", body: <><C>express</C> changes. Only the block that reads it is queued.</> },
            { label: "The chain runs", body: <>The <C>if express:</C> block gives 9 more, then the next <C>shipping</C> adds the heavy items, then <C>total</C>.</> },
            { label: "The loop doesn't", body: <><C>subtotal</C> and <C>heavy</C> don&apos;t read <C>express</C>, so the cart is not added up again.</> },
            { label: "Two texts are written", body: <>The line showing shipping, and the total. Nothing else on the page is touched.</> },
          ]}
        />
      </Part>

      <Part id="build" kind="build" title="Build a checkout">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="checkout.py" code={checkout.python} />
          <List>
            <li>
              <Strong>The loop</Strong> adds up the cart and counts the heavy items, in one pass.
            </li>
            <li>
              <Strong>The <C>match</C></Strong> checks the code someone typed. Its cases try values in order, an{" "}
              <C>if</C> after a case is a guard, and <C>case other:</C> catches the rest and names it. The next chapter,{" "}
              <A href={chapterHref("match-and-generators")}>match, generators and unpacking</A>, goes through every kind of
              case.
            </li>
            <li>
              <Strong>Shipping</Strong> is set three times, once per rule.
            </li>
            <li>
              <Strong><C>def change</C></Strong> calls <C>set_items</C>, so it is a handler. <Strong><C>def money</C></Strong>{" "}
              only formats a number, so the view calls it.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Type <C>tea10</C> in the code box: the note, the discount and the total change. Type <C>save5</C>, then take
            the Teapot out: the cart drops to 13, under 20, and the guard turns the discount off. Put it back, add a second
            Teapot, and shipping is free, since the cart has passed 50, apart from 2 for each heavy item. Then tick
            Express.
          </P>
          <LiveExample src="/live/learn/checkout.js" exportName="Checkout" title="checkout.py, compiled and running" />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={checkout.explain} />
          <P>
            Each block shows up as the computed values it sets. <C>code</C> is wired to <C>note</C> and{" "}
            <C>discount</C>, never to <C>subtotal</C>: typing a code doesn&apos;t add up the cart. <C>subtotal</C> is wired
            to <C>note</C>, because the guard <C>if subtotal &gt;= 20</C> reads it.
          </P>
        </Step>
      </Part>

      <Part id="functions" kind="concept" title="Functions of a component's own">
        <P>
          A <C>def</C> in the body is a function that can read the component&apos;s values. What it does decides where it
          can be called:
        </P>
        <Table
          head={["The function", "It is", "Call it from"]}
          rows={[
            [<>Calls a setter, such as <C key="a">set_items(...)</C></>, <Strong key="a">a handler</Strong>, <>An event: <C key="a">on_click=lambda: change(name, 1)</C>, or <C key="b">on_click=save</C> when it takes no argument</>],
            [<>Only works a value out, such as <C key="a">money(x)</C></>, <Strong key="a">a helper of the component</Strong>, <>Anywhere: the view, a computed value, a handler</>],
          ]}
        />
        <P>
          A handler reads the values it uses when it runs, so <C>change</C> always starts from the current cart. Here is
          how both compile, as plain functions inside the component:
        </P>
        <CodeBlock
          lang="javascript"
          title="checkout.js (compiled)"
          code={`${compiledFunction(checkout.compiled, "change")}\n${compiledFunction(checkout.compiled, "money")}`}
        />
        <P>
          A function the view calls is called from a live value, so when <C>money(total)</C> is shown, the text reads{" "}
          <C>total</C> through it and is wired to it, as if the f-string were written inline. A lambda works too, if one
          line is enough: <C>label = lambda n: f&quot;{"{n}"} left&quot;</C>.
        </P>
        <Callout kind="tip" title="When to use a helper instead">
          A <C>def</C> at the top of the file can be tested on its own, used by other components and imported by other
          files. Keep a function in the body when it needs the component&apos;s state or setters, or when no one else
          would use it.
        </Callout>
      </Part>

      <Part id="rules" kind="concept" title="What stays the same">
        <P>
          The body still describes the page once, and spidder keeps it that way. Each of these rules is a compile error
          with a message that says what to write instead:
        </P>
        <Table
          head={["Rule", "Why"]}
          rows={[
            [<>State changes in a handler: <C key="a">count += 1</C> in the body is an error</>, "The body runs once. Changing state there would mean nothing, or loop forever."],
            [<>A name the view reads is set on every path through a block</>, <>If no case sets it, it doesn&apos;t exist, as in Python. Give it a value before the block.</>],
            [<>Elements go in the view, not in names or lists the body builds</>, <>The view is built once, and spidder places each element itself. Use a comprehension in the view: <C key="a">ul([li(n) for n in names])</C>.</>],
            [<>A handler is called from an event, never from the view</>, "A view that changed state while it was shown would never settle."],
            [<>The view is returned once, at the end</>, <>Two <C key="a">return</C>s are two pages. Choose between parts with a conditional expression, inside the one view.</>],
          ]}
        />
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "body_unset", label: "Set on some paths only", file: "body_unset.py", output: unset },
              { id: "body_for_elements", label: "Elements built in a loop", file: "body_for_elements.py", output: forElements },
              { id: "body_handler_in_view", label: "A handler called from the view", file: "body_handler_in_view.py", output: handlerInView },
              { id: "reassign_state", label: "Changing state in the body", file: "reassign_state.py", output: reassign },
              { id: "statement_if", label: "Returning from an if", file: "statement_if.py", output: returnIf },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Set on some paths only.</Strong> <C>if score &gt;= 50: verdict = &quot;pass&quot;</C> leaves{" "}
            <C>verdict</C> unset for a low score. Write <C>verdict = &quot;fail&quot;</C> above the <C>if</C>, or add an{" "}
            <C>else</C>.
          </li>
          <li>
            <Strong>Elements built in a loop.</Strong> <C>rows.append(li(name))</C> builds elements outside the view.
            Build the data in the body if you need to, and the elements in the view:{" "}
            <C>ul([li(name) for name in names])</C>.
          </li>
          <li>
            <Strong>A handler called from the view.</Strong> <C>p(add())</C> would change state while the page is being
            shown. Pass it to an event instead: <C>on_click=add</C>.
          </li>
          <li>
            <Strong>Changing state in the body.</Strong> <C>count = count + 1</C> or <C>count += 1</C> on state is an
            error that names the setter. A name of the body&apos;s own can be set again freely.
          </li>
          <li>
            <Strong>Returning from an if.</Strong> Put the choice inside the one view:{" "}
            <C>return div(p(&quot;Open&quot;) if is_open else p(&quot;Closed&quot;))</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A `for` loop in the body adds up `items` into `subtotal`. You tick a checkbox that the loop doesn't read. Does the loop run again?",
              options: [
                { text: "Yes: the body runs again on every change" },
                { text: "No: the loop is one computed value, wired only to what it reads", correct: true },
                { text: "Yes, but its result is thrown away" },
              ],
              explanation: "The block compiles to a function inside a computed value. It reads items, so only a change to items runs it again.",
            },
            {
              question: "`shipping` is set on three lines. What does the view read?",
              options: [
                { text: "The first value" },
                { text: "The last value, built from the ones before", correct: true },
                { text: "It's an error to set a name twice" },
              ],
              explanation: "Each assignment makes the next computed value in a chain, and the view reads the latest, as Python would.",
            },
            {
              question: "`def save(): set_saved(True)` is in the body. Where can you call it?",
              options: [
                { text: "In the view, as p(save())" },
                { text: "From an event, as on_click=save", correct: true },
                { text: "Anywhere" },
              ],
              explanation: "It calls a setter, so it is a handler. Calling it while the view is worked out is a compile error.",
            },
            {
              question: "`if big: size = 2` and the view shows `size`. What happens?",
              options: [
                { text: "size is None when big is False" },
                { text: "A compile error: size isn't set on every path", correct: true },
                { text: "The view hides the text" },
              ],
              explanation: "As in Python, a name set in only one branch may not exist. Give it a value before the if.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              A component&apos;s body takes <C>if</C>, <C>for</C>, <C>while</C>, <C>try</C>, <C>match</C>, <C>+=</C> and
              names set again, as a helper does.
            </>,
            <>Each block compiles to one computed value for the names it sets, run again only when what it reads changes.</>,
            <>A name set again makes the next value in a chain; the view reads the last.</>,
            <>A <C>def</C> that calls a setter is a handler, for events. One that only works a value out can be called anywhere.</>,
            <>State changes in handlers, names are set on every path, elements stay in the view, and the view is returned once.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
