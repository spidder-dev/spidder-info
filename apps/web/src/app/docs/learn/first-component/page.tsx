import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { SetupTabs } from "@/components/docs/SetupTabs";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("first-component");

export default async function Page() {
  const [card, typo] = await Promise.all([readLearnDemo("card"), readError("typo")]);

  return (
    <ChapterLayout
      slug="first-component"
      learn={[
        "install spidder and run its live-reload dev server",
        "learn what a component is, and how elements are written as Python function calls",
        "give elements children and Tailwind classes",
        "build a profile card and see it running in your browser",
      ]}
    >
      <Part id="setup" kind="build" title="Set up">
        <P>
          spidder is a compiler: a program that reads your Python file and writes a JavaScript file that a browser can
          run. You need two things:
        </P>
        <Table
          head={["You need", "Why"]}
          rows={[
            [<>Python <C key="p">3.10</C> or newer with pip, or uv</>, "To install spidder. The compiler comes inside the package, so there is nothing else to build. uv can download Python for you."],
            ["A browser", "To see what you build. Any recent one works."],
          ]}
        />
        <P>
          Make a folder for this course, such as <C>spidder-course</C>, and open a terminal in it. You&apos;ll install
          spidder there and check that it runs.
        </P>
        <SetupTabs
          thenTitle="Check that it works"
          then={`spidder --version
# spidder 0.18.0 (Tailwind 4.3.5, spidder-ui 0.4.0)`}
        />
        <P>
          That one package gives you the compiler, the dev server, and the Python declarations your editor uses for
          autocomplete. The commands this course uses:
        </P>
        <Table
          head={["Command", "What it does"]}
          rows={[
            [<C key="a">spidder dev card.py</C>, "Serves the file as a page, and recompiles and reloads on every save"],
            [<C key="a">spidder explain card.py</C>, "Shows what each value in the file updates"],
            [<C key="a">spidder card.py</C>, "Compiles the file, so you can read the JavaScript"],
            [<C key="a">spidder build</C>, <>Builds a site to ship. <A key="b" href={chapterHref("release")}>Chapter {chapterIndex("release") + 1}</A> covers it.</>],
          ]}
        />
        <Callout kind="note" title="One file, or a project">
          This course works with single files, so each step shows exactly one new idea. For an app of your own,{" "}
          <C>spidder new my-app</C> makes a project folder with a starter app, and <C>spidder dev</C> inside it needs no
          file name. <C>spidderc</C> is an older name for the same program; both work.
        </Callout>
      </Part>

      <Part id="component" kind="concept" title="What a component is">
        <P>
          A web page is a tree of <Strong>elements</Strong>: a box that holds a heading, which holds some text, next to a
          paragraph, and so on. Each element has a tag name, like <C>div</C> (a box), <C>h2</C> (a heading) or{" "}
          <C>p</C> (a paragraph).
        </P>
        <P>
          In spidder you describe that tree in Python, inside a function. The function is a <Strong>component</Strong>.
        </P>
        <Definition term="Component">
          A Python function decorated with <C>@component</C> that returns a view: one element, which can hold others.
          Its name becomes the name you use to put it on a page.
        </Definition>
        <CodeBlock
          lang="python"
          code={`from spidder import component, div, h2, p


@component
def Greeting():
    return div(h2("Hello"), p("Welcome to spidder."))`}
        />
        <P>Three things to notice:</P>
        <List>
          <li>
            <C>from spidder import ...</C> brings in <C>component</C> and the element functions you use.
          </li>
          <li>
            <C>@component</C> marks the function, so the compiler knows to compile it.
          </li>
          <li>The function returns one element. Here it is a <C>div</C> holding a heading and a paragraph.</li>
        </List>
      </Part>

      <Part id="elements" kind="concept" title="Elements are function calls">
        <P>
          Every HTML element you can use is a Python function with the same name: <C>div</C>, <C>span</C>, <C>p</C>,{" "}
          <C>h1</C> to <C>h6</C>, <C>button</C>, <C>ul</C>, <C>li</C> and more. Calling it describes that element. The
          rules are short:
        </P>
        <CodeBlock
          lang="python"
          code={`p("Hello")                                         # one child: some text
div(h1("Title"), p("Body"))                        # children, given positionally
div(children=[h1("Title"), p("Body")])             # the same, given by keyword
p("Hello", className="text-sm text-zinc-400")      # classes, for styling
div(h1("Title"), p("Body"), className="rounded-xl border p-6")`}
        />
        <Table
          head={["You write", "It means"]}
          rows={[
            ["Positional arguments", "The element's children, in order: text or other elements."],
            [<><C key="c">children=[...]</C></>, "The same as positional children, given by keyword."],
            [<><C key="k">className=&quot;...&quot;</C></>, <>The element&apos;s CSS classes. It is called <C key="cl">className</C> rather than <C key="c2">class</C> because <C key="c3">class</C> is a Python keyword.</>],
          ]}
        />
        <P>
          The examples in this tutorial style elements with <Strong>Tailwind CSS</Strong> classes such as{" "}
          <C>text-2xl</C> (large text) or <C>rounded-xl</C> (rounded corners). Tailwind is optional: <C>className</C> takes
          any classes you like, and <C>style</C> takes a Python dict instead, as{" "}
          <A href={chapterHref("attributes")}>chapter {chapterIndex("attributes") + 1}</A> shows. The full list of elements and attributes is in the{" "}
          <A href="/docs/elements">reference</A>.
        </P>
        <H3>A tree, built once</H3>
        <P>
          When the page opens, spidder runs your component&apos;s body one time to build these elements, then puts them
          on the page. That &quot;one time&quot; matters more than it looks: the whole of{" "}
          <A href={chapterHref("built-once")}>chapter {chapterIndex("built-once") + 1}</A> is about it.
        </P>
        <Callout kind="note" title="Your editor understands this code">
          The <C>spidder</C> Python package declares <C>component</C>, <C>state</C> and every element, so your editor
          can autocomplete and type-check them. It contains no real implementation: calling one from Python, for example
          by running your component directly, raises <C>RuntimeError</C> with a message telling you to compile the file
          instead. Your Python is compiled, never run. In VS Code, the{" "}
          <A href="/docs/vscode">spidder extension</A> also underlines spidder&apos;s own errors each time you save, and
          shows above each value what it updates.
        </Callout>
      </Part>

      <Part id="build" kind="build" title="Build a profile card">
        <Step n={1} title="Write it">
          <P>
            Create <C>card.py</C>. It is a component with no logic at all: a box with a label, a name and a sentence.
          </P>
          <CodeBlock lang="python" title="card.py" code={card.python} />
          <List>
            <li>
              The outer <C>div</C> takes its three children by position, and its classes last, after them: Python
              puts keyword arguments after the rest.
            </li>
            <li>Each child is an element with one text child and a few classes.</li>
          </List>
        </Step>
        <Step n={2} title="Serve it with live reload">
          <CodeBlock lang="bash" title="Terminal" code={`spidder dev card.py\n# open http://127.0.0.1:8000/`} />
          <P>
            <C>spidder dev</C> compiles the file and serves it as a page at <C>http://127.0.0.1:8000/</C>. It puts the{" "}
            <Strong>last</Strong> component in the file on the page (pass <C>--component NAME</C> to choose another).
            Leave it running:
          </P>
          <List>
            <li>Save the file, and it recompiles and the open tab reloads.</li>
            <li>
              Make a mistake, and the page is replaced by the compiler&apos;s report, with the Python line, until you fix
              it.
            </li>
          </List>
        </Step>
        <Step n={3} title="See it">
          <P>
            Here is <C>card.py</C>, compiled and running. There is nothing to click: the counter in the corner stays at 0,
            because nothing on the card ever changes.
          </P>
          <LiveExample src="/live/learn/card.js" exportName="ProfileCard" title="card.py, compiled and running" />
        </Step>
        <Step n={4} title="Change it">
          <P>
            Edit the name, or change <C>text-red-400</C> to <C>text-sky-400</C>, and save. The tab reloads with your
            change. Try deleting a closing bracket to see a compile error in the page, then put it back.
          </P>
        </Step>
        <Step n={5} title="Ask what can change">
          <P>
            <C>spidder explain</C> lists everything in a file that can change, and what it writes. For the card, the
            answer is nothing:
          </P>
          <WireMap explain={card.explain} />
          <P>
            Every element and piece of text is built once and never written again. In{" "}
            <A href={chapterHref("live-values")}>chapter {chapterIndex("live-values") + 1}</A> you will add something that can change, and this report will
            start to fill up.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <P>
          The compiler checks your file before anything runs. A misspelled name is reported with the file, line and
          column, and the spot underlined. This is the compiler&apos;s real output:
        </P>
        <div className="my-6">
          <ErrorTerminal errors={[{ id: "typo", label: "A typo", file: "typo.py", output: typo }]} />
        </div>
        <List>
          <li>
            <Strong>Forgetting <C>@component</C></Strong>: the compiler only compiles decorated functions. A file with
            none is rejected with <C>no `@component` function found in this file</C>.
          </li>
          <li>
            <Strong>Forgetting to import an element</Strong>: the compiler knows every element by name and won&apos;t
            complain, but your editor will flag the undefined name. Keep the <C>from spidder import ...</C> line complete
            so the file stays valid Python.
          </li>
          <li>
            <Strong>Writing <C>class=</C></Strong>: it is a Python syntax error. Use <C>className=</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: 'What does `div(h1("Title"), p("Body"))` describe?',
              options: [
                { text: "Three separate elements side by side" },
                { text: "A `div` containing a heading and a paragraph", correct: true },
                { text: "A function call that runs in the browser" },
              ],
              explanation: "Positional arguments are children, so the heading and the paragraph sit inside the `div`.",
            },
            {
              question: "Why is it `className=` and not `class=`?",
              options: [
                { text: "`class` is a Python keyword, so it can't be a keyword argument", correct: true },
                { text: "Because Tailwind requires it" },
                { text: "It is a typo that stuck" },
              ],
              explanation: "Python reserves `class` for defining classes, so the attribute is spelled `className`.",
            },
            {
              question: "What happens if you run `card.py` with Python and call `ProfileCard()`?",
              options: [
                { text: "It prints the HTML" },
                { text: "It opens a browser" },
                { text: "It raises an error telling you to compile the file instead", correct: true },
              ],
              explanation: "The `spidder` package only declares names for your editor. Your Python is compiled, never run.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A <Strong>component</Strong> is a function decorated with <C>@component</C> that returns one element.</>,
            <>Elements are functions named after HTML tags. Positional arguments, or <C>children=[...]</C>, are children.</>,
            <><C>className</C> sets an element&apos;s classes. The examples use Tailwind.</>,
            <><C>spidder dev file.py</C> serves a file with live reload; <C>spidder explain</C> shows what can change.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
