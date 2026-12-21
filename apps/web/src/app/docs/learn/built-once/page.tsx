import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("built-once");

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
  const [card, counter, statementIf, assignment] = await Promise.all([
    readLearnDemo("card"),
    readLearnDemo("counter"),
    readError("statement_if"),
    readError("view_assignment"),
  ]);

  return (
    <ChapterLayout
      slug="built-once"
      learn={[
        "understand what “built once” means, and what happens when the page loads and when you click",
        "compare spidder with React and Streamlit, and see why it re-runs nothing",
        "read the JavaScript the compiler makes from a component, line by line",
        "learn which Python is allowed in a component body, and why",
      ]}
    >
      <Part id="idea" kind="concept" title="The idea everything follows from">
        <P>
          In <A href={chapterHref("first-component")}>chapter {chapterIndex("first-component") + 1}</A> you wrote a function, <C>ProfileCard</C>, and it
          turned into a card on the page. A natural guess is that the function is called whenever the page needs to show
          the card. It isn&apos;t. It is called <Strong>once</Strong>.
        </P>
        <Definition term="Build, not render">
          A component is <Strong>built once</Strong>. Its body runs one time to create real page elements, and never runs
          again. There is no re-render: when something changes, no function re-runs and nothing is compared.
        </Definition>
        <P>
          Everything else in spidder follows from this one rule: how state works, why the compiler rejects some Python,
          and why there is no list of dependencies to keep up to date. Keep it in mind for the rest of the tutorial.
        </P>
      </Part>

      <Part id="timeline" kind="concept" title="What happens, step by step">
        <H3>When the page loads</H3>
        <Timeline
          steps={[
            { label: "The browser loads the compiled files", body: <>Your component, compiled to JavaScript, and spidder&apos;s small runtime.</> },
            {
              label: "mount calls your component",
              body: (
                <>
                  <C>mount(ProfileCard, target)</C> calls <C>ProfileCard()</C>. This is the only time it is ever called.
                </>
              ),
            },
            {
              label: "The body builds the elements",
              body: "It creates each element, sets its classes, adds its text and nests the elements inside each other. Anything that can change is connected to the spot it appears in.",
            },
            { label: "mount puts the result on the page", body: "The finished tree is added to the page in one go. The component's work is done." },
          ]}
        />
        <H3>When you click a button</H3>
        <P>
          Take a counter like the one in <A href={chapterHref("live-values")}>chapter {chapterIndex("live-values") + 1}</A>: a button that adds one to a
          count shown on the page.
        </P>
        <Timeline
          steps={[
            { label: "The click runs the button's handler", body: <>Its handler is <C>lambda: set_count(count + 1)</C>, compiled.</> },
            { label: "The setter stores the new value", body: <><C>count</C> is now 1, and it remembers which spots on the page show it.</> },
            { label: "Only those spots are written", body: "Each text that shows the count is rewritten. Nothing else on the page is touched." },
            {
              label: "That's all",
              body: (
                <>
                  <C>Counter()</C> is not called again. Nothing is rebuilt, and there is no old and new version of the page to
                  compare.
                </>
              ),
            },
          ]}
        />
      </Part>

      <Part id="compare" kind="concept" title="Compared with React and Streamlit">
        <P>
          If you have used another UI tool, this is where spidder differs most. Here is what happens when you click a
          button:
        </P>
        <Table
          head={["When you click a button", "What runs"]}
          rows={[
            ["Streamlit", "Your whole script runs again, from the top."],
            ["React", "The component's function runs again, and its new output is compared with the old to find what changed."],
            [<Strong key="s">spidder</Strong>, "Only the spots that show the value that changed are written. Nothing re-runs."],
          ]}
        />
        <Definition term="No reruns">
          A change writes to the spots on the page that depend on it, and nothing re-runs. spidder calls those
          connections <Strong>wires</Strong>; <A href={chapterHref("wires")}>chapter {chapterIndex("wires") + 1}</A> shows how to see them.
        </Definition>
        <P>
          Re-running works, but it costs time on every change, and the cost grows with the page. React adds tools to
          limit re-running, such as <C>useMemo</C> and <C>React.memo</C>. spidder avoids the problem instead: the
          compiler works out ahead of time which spot each value feeds, so at click time there is nothing to work out.
        </P>
      </Part>

      <Part id="read-card" kind="build" title="Read what your component became">
        <Step n={1} title="Compile the card">
          <CodeBlock lang="bash" title="Terminal" code={`spidder card.py --out-dir dist\n# writes dist/card.js and dist/runtime.js`} />
          <P>
            You don&apos;t need to write JavaScript to use spidder, but reading the output once makes &quot;built
            once&quot; concrete. Here is all of <C>card.js</C>, unedited:
          </P>
          <CodeBlock lang="javascript" title="dist/card.js" code={card.compiled} />
        </Step>
        <Step n={2} title="Read it line by line">
          <Table
            head={["JavaScript", "What it does"]}
            rows={[
              [<C key="a">export function ProfileCard()</C>, "Your component, as a JavaScript function with the same name."],
              [<C key="b">document.createElement(&quot;div&quot;)</C>, "Creates a real page element, here a div."],
              [<C key="c">.className = &quot;...&quot;</C>, "Sets its classes, from your className."],
              [<C key="d">document.createTextNode(&quot;...&quot;)</C>, "Creates a piece of text."],
              [<C key="e">parent.appendChild(child)</C>, "Puts one element or text inside another."],
              [<C key="f">return __el1</C>, "Hands back the outer element. The function never puts anything on the page itself."],
            ]}
          />
          <P>
            That is the whole function: build the elements, nest them, return the outer one. There is no loop that waits
            for changes and nothing that runs again.
          </P>
        </Step>
        <Step n={3} title="See where mount comes in">
          <P>To put a compiled component on a page yourself, you call the runtime&apos;s mount with the element to place it in:</P>
          <CodeBlock
            lang="javascript"
            title="in your page"
            code={`import { mount } from "./runtime.js";
import { ProfileCard } from "./card.js";

const unmount = mount(ProfileCard, document.getElementById("app"));`}
          />
          <P>
            <C>mount</C> calls <C>ProfileCard()</C> once, adds the element it returns to the page, and gives you back a
            function. Calling <C>unmount()</C> removes the card and switches off everything it connected.{" "}
            <C>spidder dev</C> does this for you.
          </P>
        </Step>
      </Part>

      <Part id="read-counter" kind="build" title="Now read one that changes">
        <P>
          The card has nothing that changes. The counter from <A href={chapterHref("live-values")}>chapter {chapterIndex("live-values") + 1}</A> does.
          Here is its compiled output; the marked lines are the only code that runs again when you click:
        </P>
        <CodeBlock lang="javascript" title="dist/counter.js" code={counter.compiled} mark={linesWith(counter.compiled, "__rt.effect(")} />
        <List>
          <li>
            <C>{'__rt.devState("Counter.count", 0)'}</C> is the state: a box holding 0 that remembers who reads it.{" "}
            <C>count.get()</C> reads it, and <C>set_count</C> calls <C>count.set(v)</C>. The name lets{" "}
            <C>spidder dev</C> keep the value when you save; a release build writes <C>__rt.signal(0)</C>.
          </li>
          <li>
            Each marked line is an <C>__rt.effect</C>: a small function that writes one piece of text. It runs once when
            the counter is built, and again only when <C>count</C> changes.
          </li>
          <li>
            <C>addEventListener(&quot;click&quot;, ...)</C> connects the button to your handler.
          </li>
          <li>
            Everything else, including the button and its label, is built once and never touched again.
          </li>
        </List>
        <P>
          You&apos;ll meet these marked lines again in <A href={chapterHref("wires")}>chapter {chapterIndex("wires") + 1}</A>, under their proper
          name.
        </P>
      </Part>

      <Part id="rules" kind="concept" title="What this means for your code">
        <P>
          Because the body runs only once, a component body holds <C>state(...)</C> declarations, values worked out from
          them, and one <C>return</C> of the view, at the end. Code that would decide the view once and then be
          forgotten, like a <C>return</C> inside an <C>if</C>, is rejected, and the compiler tells you what to write
          instead.
        </P>
        <Table
          head={["Instead of", "Write"]}
          rows={[
            [<>Returning a view from inside an <C key="i">if</C></>, <>A conditional expression in the view: <C key="e">p(&quot;Open&quot;) if is_open else p(&quot;Closed&quot;)</C></>],
            [<>Storing an element, like <C key="a">header = h1(title)</C></>, <>Put it in the view, or make it a component</>],
            [<>A <C key="f">for</C> loop that builds elements</>, <>A list comprehension: <C key="l">ul([li(t) for t in todos])</C></>],
          ]}
        />
        <Callout kind="tip" title="Expressions, not statements">
          A good rule of thumb: everything that depends on something that can change goes <Strong>in the view</Strong>, as
          an expression. Python already has expression forms for choosing (<C>x if cond else y</C>) and repeating (list
          comprehensions), so you lose nothing. Working a <Strong>value</Strong> out is different: an assignment like{" "}
          <C>total = price * qty</C>, or an <C>if</C> or <C>for</C> that sets one, is allowed. spidder turns it into a{" "}
          <A href={chapterHref("computed")}>computed value</A> that is worked out again when what it reads changes, as
          you&apos;ll see later.
        </Callout>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <P>These are the compiler&apos;s real messages:</P>
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "statement_if", label: "Returning from an if", file: "statement_if.py", output: statementIf },
              { id: "view_assignment", label: "An element in a name", file: "view_assignment.py", output: assignment },
            ]}
          />
        </div>
        <P>
          Both messages say what to write instead: one view with the choice inside it, and the element placed in the
          view.
        </P>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "You click a button that changes `count`. How many times does the component's function run?",
              options: [{ text: "Once more" }, { text: "Zero times", correct: true }, { text: "Once for every element on the page" }],
              explanation: "It ran once, when the page was built. A click only writes the spots that show `count`.",
            },
            {
              question: "What does the compiled `ProfileCard()` function do?",
              options: [
                { text: "Builds the elements and returns the outer one", correct: true },
                { text: "Waits in a loop for changes" },
                { text: "Puts itself on the page and redraws it on every change" },
              ],
              explanation: "It is construction code that returns an element. `mount` is what puts it on the page.",
            },
            {
              question: "Why is `if is_open: return div(...)` rejected in a component body?",
              options: [
                { text: "spidder doesn't support conditions" },
                { text: "The body runs once, so the choice of view would be made once and never again", correct: true },
                { text: "It makes the bundle bigger" },
              ],
              explanation: `Choices between views are supported, as expressions in the view, where they keep updating. Chapter ${chapterIndex("conditionals") + 1} covers them.`,
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A component is <Strong>built once</Strong>: its body runs one time, when <C>mount</C> calls it.</>,
            <>A change writes only the spots that depend on it. <Strong>Nothing re-runs</Strong> and nothing is compared.</>,
            <>The compiled function is plain construction code: create elements, nest them, return the outer one.</>,
            <>A body holds <C>state(...)</C>, values worked out from it, and one <C>return</C> at the end. Choices and repetition of elements go in the view, as expressions.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
