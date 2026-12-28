import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo, readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("shared-state");

/** The lines of a compiled module that make shared state. */
function sharedLines(code: string): string {
  return code
    .split("\n")
    .filter((line) => line.startsWith("export const"))
    .join("\n");
}

export default async function Page() {
  const [shop, store, storeJs, inHelper] = await Promise.all([
    readLearnDemo("shop"),
    readDemo("spidder/learn/lib/store.py"),
    readDemo("public/live/learn/lib/store.js"),
    readError("shared_in_helper"),
  ]);

  return (
    <ChapterLayout
      slug="shared-state"
      learn={[
        "share one value between components anywhere in an app, with no props passed down",
        "why it outlives the components and pages that show it",
        "what shadows it, and why only components read and set it",
        "what it compiles to",
      ]}
    >
      <Part id="problem" kind="concept" title="One value, far apart">
        <P>
          Some values belong to the whole app, not to one component: who is logged in, what is in the cart, the theme.
          The header shows the cart&apos;s size; a product, three components further down, adds to it. With{" "}
          <A href={chapterHref("props")}>props</A> and <A href={chapterHref("children-callbacks")}>callbacks</A>, the cart
          would live at the top and travel down through every component between them, each passing it on without using it.
        </P>
        <P>
          Instead, make the state at the top of a file, outside any component. Every component that imports it shares
          it:
        </P>
        <CodeBlock lang="python" title="lib/store.py" code={store} />
        <Definition term="Shared state">
          <C>state()</C> at the top of a file: one live value for the whole app. Any component that imports it can show
          it and set it, and setting it writes only the places that show it.
        </Definition>
      </Part>

      <Part id="build" kind="build" title="Build a shop">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="shop.py" code={shop.python} />
          <List>
            <li>
              <C>Badge</C>, inside <C>Header</C>, shows how many items are in the cart. Nothing passes it the cart.
            </li>
            <li>
              <C>AddButton</C>, inside a list row of <C>Products</C>, sets the cart with <C>set_cart</C>, as it would its
              own state.
            </li>
            <li>
              <C>CartPanel</C> lists the items and the total, and can clear them. It can be hidden and shown again.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Add a few things, hide the cart, add one more, and show it again: it shows the cart as it is now, because the
            cart never belonged to it.
          </P>
          <LiveExample src="/live/learn/shop.js" exportName="Shop" title="shop.py, compiled and running" />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={shop.explain} />
          <P>
            <C>cart</C> appears under each component that reads it, as <C>shared state</C>. Adding an item writes the
            badge, the list and the total: those wires, and nothing else.
          </P>
        </Step>
      </Part>

      <Part id="rules" kind="concept" title="The rules">
        <Table
          head={["Rule", "Why"]}
          rows={[
            ["It is made once, when the app starts", "It belongs to the file, not to a component, so it lives as long as the app."],
            ["It outlives components and pages", <>A component that leaves and comes back, or a <A key="a" href={chapterHref("pages")}>Router</A> changing page, finds it as it was. A reload starts it again; <A key="b" href="/docs/saved-state">saved_state()</A>, in place of <C key="c">state()</C>, keeps it.</>],
            ["A local name hides it", <>A component&apos;s own <C key="a">state()</C> or prop named <C key="b">cart</C> is its own, as a local name is in Python.</>],
            ["Only components read or set it", <>A helper call has no wires of its own, so a helper that read <C key="a">cart</C> would never update what shows it. Pass the value in, <C key="b">total(cart)</C>, as <C key="c">CartPanel</C> does.</>],
          ]}
        />
        <P>It compiles to one signal and its setter, made when the module loads:</P>
        <CodeBlock lang="javascript" title="lib/store.js (compiled)" code={sharedLines(storeJs)} />
        <P>
          Each component imports them and reads <C>cart.get()</C> in its effects, as it reads its own state. There is
          nothing else to it: no provider, no context, no store library.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[{ id: "shared_in_helper", label: "Shared state in a helper", file: "shared_in_helper.py", output: inHelper }]}
          />
        </div>
        <List>
          <li>
            <Strong>Reading shared state in a helper.</Strong> Give it to the helper as an argument from the component.
          </li>
          <li>
            <Strong>Changing it in place.</Strong> <C>cart.append(item)</C> is the same mistake as with any state: make a
            new list, <C>set_cart(cart + [item])</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A component that shows the cart is hidden, the cart changes, and it is shown again. What does it show?",
              options: [
                { text: "The cart as it was when it was hidden" },
                { text: "The cart as it is now", correct: true },
                { text: "An empty cart" },
              ],
              explanation: "The cart belongs to its file, not to the component, so it changed while the component was away.",
            },
            {
              question: "Which of these can read `cart`?",
              options: [
                { text: "A component that imports it", correct: true },
                { text: "A helper function in the same file" },
                { text: "A constant at the top of the file" },
              ],
              explanation: "Only a component reads or sets it, so what shows it has a wire. A helper gets it as an argument.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <><C>state()</C> at the top of a file is shared by every component that imports it.</>,
            <>Setting it writes only what shows it, on every page.</>,
            <>It outlives components and pages; a local name with the same name hides it.</>,
            <>Only components read and set it; helpers get it as an argument.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
