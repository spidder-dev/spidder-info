// The docs' sections, one per page. Split out of the old single docs page; the bodies are as they were.
import type { ReactNode } from "react";
import type { DocsContentId } from "@/lib/docs";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { FramedExample } from "@/components/docs/FramedExample";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { SetupTabs } from "@/components/docs/SetupTabs";
import { ErrorTerminal, type CapturedError } from "@/components/sections/ErrorTerminal";
import { attributes, elements } from "@/lib/compiler";
import { componentDocs } from "@/lib/components";
import { readDemo } from "@/lib/demos";
import { lineOf } from "@/lib/highlight";
import { site } from "@/lib/site";


const errorCases = [
  { id: "typo", label: "A typo", file: "typo.py" },
  { id: "mutation", label: "Mutating state", file: "mutation.py" },
  { id: "statement_if", label: "Returning from an if", file: "statement_if.py" },
  { id: "unknown_prop", label: "An unknown prop", file: "unknown_prop.py" },
  { id: "prop_type", label: "A prop of the wrong type", file: "prop_type.py" },
  { id: "callback_arity", label: "A callback's arguments", file: "callback_arity.py" },
  { id: "click_value", label: "A click with a value", file: "click_value.py" },
  { id: "computed_prop", label: "Reusing a prop's name", file: "computed_prop.py" },
  { id: "helper_args", label: "A helper's arguments", file: "helper_args.py" },
  { id: "imports/typo", label: "A misspelled import", file: "app.py" },
  { id: "imports/circular", label: "A circular import", file: "app.py" },
];


const features = [
  ["Just Python", "Conditionals are `x if cond else y`, lists are comprehensions. No new syntax and no JSX."],
  ["Surgical updates", "Each value is wired to the nodes it feeds at build time. A change writes only those nodes."],
  ["No virtual DOM", "Your component body runs once. Nothing re-renders, so nothing needs diffing."],
  ["Errors at build time", "Unsupported code is rejected with a file, line, column and a suggested fix."],
  ["Python semantics", "`[]` is falsy, `==` compares lists by value, `sorted()` sorts numbers as numbers."],
  ["Keyed lists", "Rows keep their identity across changes, and the runtime moves the fewest nodes it can."],
  ["Readable output", "The generated JavaScript is plain code you can read and step through in DevTools."],
  ["Bring your own CSS", "`className` takes any classes, fixed or computed. The examples use Tailwind CSS."],
  ["Components and props", "A component is a function and its props are its parameters, with defaults and type hints."],
  ["Checked calls", "A prop the component doesn't have, or a value of the wrong type, is a compile error at the call."],
  ["Components across files", "`from ui import Button` is a plain Python import. Calls are checked against the other file's real signatures."],
  ["Small release builds", "`--release` ships one minified file with only the runtime your app uses."],
  ["Forms", "A handler receives what was typed, ticked, picked or pressed. Submitting never reloads the page."],
  ["A component library", "`spidder.ui`: thirty-nine accessible components, written in spidder, checked like your own."],
  ["Timers that clean up", "`every` and `after` belong to their component and stop when it leaves. There is no cleanup to forget."],
  ["Loading data", "`fetch(url)` gives data, loading and error, and fetches again when state its URL reads changes. No dependency list."],
  ["Sending data", "`post`, `put`, `patch` and `delete` give a function that sends, with no double submits, and `then=reload` to refresh."],
  ["Answers as they arrive", "`stream=\"text\"` shows an AI's reply while it is being written, and `stream=\"jsonl\"` a long job's progress, with a way to stop."],
  ["File uploads", "Pick or drop files, preview them, and send them as a form with progress and Cancel. `FilePicker` does it in one line."],
  ["Everyday Python", "Arithmetic, builtins, string methods, slices, format specs and helper functions, every answer matching CPython."],
  ["Computed values", "`total = sum(prices)` in a component is a live value, worked out once per change. No dependency list."],
  ["Tests in Python", "`spidder test` clicks and types through your components in a browser on your machine, with `mock_fetch` for the server and `wait()` for timers."],
  ["In your editor", "The VS Code extension underlines errors as you type with a quick fix, shows what each value updates, completes Tailwind classes, previews your app and runs your tests."],
];

/** The text of one exported function in a compiled module. */
function exportedFunction(code: string, name: string): string {
  const start = code.indexOf(`export function ${name}(`);
  if (start === -1) throw new Error(`exportedFunction: ${name} not found`);
  const end = code.indexOf("\n}\n", start);
  return code.slice(start, end + 2);
}

/** Render `code` spans in a short string. */
function Inline({ text }: { text: string }) {
  return <>{text.split(/(`[^`]+`)/).map((part, i) => (part.startsWith("`") ? <C key={i}>{part.slice(1, -1)}</C> : part))}</>;
}

/** What the sections show that is read from files: the demos, their sizes, the captured errors. */
export async function loadDocsData() {
  // The tutorial shows the exact files its live example runs.
  const [tutorialPy, tutorialJs, tasksPy, tasksJs, inspectPy, stylesPy] = await Promise.all([
    readDemo("spidder/docs_counter.py"),
    readDemo("public/live/docs_counter.js"),
    readDemo("spidder/docs_tasks.py"),
    readDemo("public/live/docs_tasks.js"),
    // The app in public/media/inspect.webp, whose box names its lines.
    readDemo("spidder/docs_inspect.py"),
    readDemo("spidder/docs_styles.py"),
  ]);
  const badgeJs = exportedFunction(tasksJs, "Badge");
  const sizes = JSON.parse(await readDemo("public/live/learn/release/sizes.json")) as Record<
    "counter" | "tasks" | "list" | "tracker" | "runtime",
    { development: number; release: number }
  >;
  const kb = (n: number) => `${(n / 1000).toFixed(1)} KB`;
  const errors: CapturedError[] = await Promise.all(
    errorCases.map(async (c) => ({ ...c, output: (await readDemo(`public/live/errors/${c.id}.txt`)).trimEnd() })),
  );

  return { tutorialPy, tutorialJs, tasksPy, tasksJs, inspectPy, stylesPy, badgeJs, sizes, kb, errors };
}

export type DocsData = Awaited<ReturnType<typeof loadDocsData>>;

/** An old `/docs#id` link's page now: every section, and the headings inside them that have ids. */
export const docsAnchors: Record<string, string> = {
  "overview": "/docs",
  "features": "/docs/features",
  "mental-model": "/docs/mental-model",
  "comparison": "/docs/comparison",
  "status": "/docs/status",
  "quick-start": "/docs/quick-start",
  "projects": "/docs/projects",
  "inspect": "/docs/inspect",
  "styling": "/docs/styling",
  "tutorials": "/docs/tutorials",
  "components": "/docs/components",
  "state": "/docs/state",
  "computed": "/docs/computed",
  "elements": "/docs/elements",
  "events": "/docs/events",
  "forms": "/docs/forms",
  "conditionals": "/docs/conditionals",
  "lists": "/docs/lists",
  "helpers": "/docs/helpers",
  "props": "/docs/props",
  "children": "/docs/children",
  "callbacks": "/docs/callbacks",
  "builders": "/docs/builders",
  "lifetime": "/docs/lifetime",
  "fetching": "/docs/fetching",
  "sending": "/docs/sending",
  "uploads": "/docs/uploads",
  "streaming": "/docs/streaming",
  "fastapi": "/docs/fastapi",
  "server-tables": "/docs/server-tables",
  "imports": "/docs/imports",
  "pages": "/docs/pages",
  "testing": "/docs/testing",
  "release": "/docs/release",
  "library": "/docs/library",
  "expressions": "/docs/expressions",
  "python-semantics": "/docs/python-semantics",
  "stdlib": "/docs/stdlib",
  "errors": "/docs/errors",
  "cli": "/docs/cli",
  "limitations": "/docs/limitations",
  "glossary": "/docs/glossary",
  "customising": "/docs/library#customising"
};

export const docsContent: Record<DocsContentId, { title: string; body: (d: DocsData) => ReactNode }> = {
  overview: {
    title: "What is spidder?",
    body: ({ sizes, kb }) => (
      <>
                <P>
                  spidder is a <Strong>compiler for building web user interfaces in Python</Strong>. You write components
                  as ordinary Python functions. Before anything reaches the browser, spidder turns them into small,
                  readable JavaScript that builds the page and then updates{" "}
                  <Strong>exactly the DOM node whose value changed</Strong>.
                </P>
                <P>
                  There is no virtual DOM, no diffing, and no Python interpreter shipped to the browser. A release build
                  is one file holding your components and only the part of the runtime they use: {kb(sizes.counter.release)}{" "}
                  gzipped for a counter, {kb(sizes.tracker.release)} for a three-file app.
                </P>
                <CodeBlock
                  lang="python"
                  title="counter.py"
                  code={`from spidder import component, state, div, h1, button


@component
def Counter():
    count, set_count = state(0)

    return div(
        h1(f"Clicks: {count}", className="text-4xl font-bold"),
        button("Increment", on_click=lambda: set_count(count + 1)),
    )`}
                />
                <P>
                  That is a complete spidder app. When the button is clicked, the one text node inside the{" "}
                  <C>&lt;h1&gt;</C> is rewritten. Nothing else on the page is touched or even looked at.
                </P>
                <H3>Who it is for</H3>
                <List>
                  <li>
                    <Strong>Python developers</Strong> who want a fast front end without switching to JavaScript and its
                    tooling.
                  </li>
                  <li>
                    <Strong>Students</Strong> who know Python and are meeting the web for the first time.
                  </li>
                  <li>
                    <Strong>Data and ML teams</Strong> whose back end is already Python and who want the UI in the same
                    language.
                  </li>
                </List>
      </>
    ),
  },
  features: {
    title: "Features",
    body: () => (
      <>
                <div className="my-6 grid gap-3 sm:grid-cols-2">
                  {features.map(([title, body]) => (
                    <div key={title} className="rounded-xl border border-white/[0.07] bg-ink-900 p-5">
                      <h3 className="text-[15px] font-semibold text-silk">{title}</h3>
                      <p className="mt-1.5 text-[14px] leading-relaxed text-silk-2">
                        <Inline text={body} />
                      </p>
                    </div>
                  ))}
                </div>
      </>
    ),
  },
  "mental-model": {
    title: "How it works",
    body: () => (
      <>
                <P>
                  The one idea to hold on to: <Strong>a component body runs exactly once</Strong>, when the component is
                  created. It builds real DOM nodes and connects each reactive value to the nodes that show it. It is
                  never called again.
                </P>
                <P>
                  React re-runs your component on every change, builds a new virtual tree, and compares it with the old
                  one to find what to update. spidder works out those connections ahead of time instead, so at run time
                  there is nothing to compare. This is the model Solid.js and Leptos use, reached from Python.
                </P>
                <H3>The compiler pipeline</H3>
                <Table
                  head={["Stage", "What happens"]}
                  rows={[
                    [<Strong key="a">1. Parse</Strong>, <>Your <C>.py</C> file is parsed by <C>ruff_python_parser</C>, the parser Ruff uses.</>],
                    [<Strong key="b">2. Analyse</Strong>, <>spidder checks the code stays inside the supported subset, then records which DOM node every value feeds (the <C>ComponentIR</C>).</>],
                    [<Strong key="c">3. Generate</Strong>, <>The IR becomes a JavaScript module. A WebAssembly back end is planned; it replaces only this stage.</>],
                  ]}
                />
                <H3>What runs in the browser</H3>
                <P>
                  Each piece of state becomes a <Strong>signal</Strong>: a value that remembers who reads it. Each place a
                  value is shown becomes an <Strong>effect</Strong>: a tiny function that writes one node. Setting a
                  signal re-runs only the effects that read it. Static text gets no effect at all.
                </P>
                <P>
                  To see why this matters, and how signals and effects work line by line, the tutorial has two chapters
                  on it: <A href="/docs/learn/how-pages-update">How a page updates</A> compares rebuilding, the virtual
                  DOM and surgical updates side by side, and{" "}
                  <A href="/docs/learn/under-the-hood">Under the hood</A> walks through the real runtime.
                </P>
                <P>
                  For the whole path drawn step by step, beside a counter you can click, see{" "}
                  <A href="/docs/how-it-works">How it works: live demo</A>.
                </P>
                <Callout kind="note" title="Your Python never runs">
                  The <C>spidder</C> package you import from holds declarations only, so editors can autocomplete and
                  type-check your components. Running the file with Python raises an error telling you to compile it
                  instead.
                </Callout>
      </>
    ),
  },
  comparison: {
    title: "Compared with React",
    body: () => (
      <>
                <P>If you have used React, most ideas map across directly.</P>
                <Table
                  head={["", "React", "spidder"]}
                  rows={[
                    ["Language", "JavaScript or TypeScript, plus JSX", "Python"],
                    ["Component runs", "On every update", "Once"],
                    ["Finding changes", "Virtual DOM diff at run time", "Worked out at build time"],
                    ["State", <C key="s1">const [n, setN] = useState(0)</C>, <C key="s2">n, set_n = state(0)</C>],
                    ["Props", <C key="p1">{'<Badge label="New" tone="green" />'}</C>, <C key="p2">{'Badge("New", tone="green")'}</C>],
                    ["Children", <C key="h1">props.children</C>, <>a <C key="h2">children</C> parameter</>],
                    ["Conditionals", <C key="c1">{"{ok ? <A/> : <B/>}"}</C>, <C key="c2">a() if ok else b()</C>],
                    ["Lists", <C key="l1">{"items.map(i => <li key={i.id}>…</li>)"}</C>, <C key="l2">{'[li(…, key=i["id"]) for i in items]'}</C>],
                    ["Effect dependencies", "Dependency arrays, written by hand", "Found by the compiler"],
                    ["Mutating state in place", "Compiles, then the UI silently goes stale", "Rejected at build time"],
                  ]}
                />
                <Callout kind="tip" title="Where the speed comes from">
                  The win over React comes from skipping the virtual DOM, not from WebAssembly. WASM cannot touch the DOM
                  directly; it goes through JavaScript either way. That is why version 1 emits JavaScript.
                </Callout>
      </>
    ),
  },
  status: {
    title: "Status and requirements",
    body: () => (
      <>
                <P>
                  spidder is <Strong>pre-alpha</Strong>. It compiles a deliberately small part of Python and is not ready
                  for production. What it accepts is tested hard. As of 0.24.3: 802 compiler tests, 2,381 checks in each of
                  headless Chrome, Firefox and WebKit, Safari&apos;s engine (every page run against both the development
                  build and the release bundle), 437 answers, 350 helper calls and 1,068 standard-library calls checked
                  against CPython itself, and a seeded stress test of 5,200 random list operations.
                </P>
                <Table
                  head={["You need", "For"]}
                  rows={[
                    [<>Python <C key="p">3.10+</C> and pip, or uv</>, <>Installing it (uv can download Python for you). The compiler comes inside the wheel: no Rust, no Node</>],
                    ["A modern browser", "Running it. The output is an ES module."],
                    ["An internet connection, to install", <>Only for pip, or uv. After that <C key="b">spidder dev</C> and <C key="c">spidder build</C> work offline: Tailwind comes inside spidder, so even the first build downloads nothing (from 0.24.4)</>],
                    ["Any static host", <>Serving the built <C key="d">dist/</C> folder</>],
                  ]}
                />
                <Callout kind="note" title="Installing">
                  <C>pip install spidder</C> (or <C>uv pip install spidder</C>) installs version {site.version} from PyPI, with ready-built wheels for Linux (x86-64
                  and ARM), macOS (Intel and Apple Silicon) and Windows. A wheel is 5 to 6 MB, with the compiler and
                  Tailwind inside: half of what it was before 0.24.5. The command is <C>spidder</C>;{" "}
                  <C>spidderc</C>, its older name, starts the same program, so older scripts keep working. Building from
                  source instead needs Rust 1.98 or newer.
                </Callout>
      </>
    ),
  },
  "quick-start": {
    title: "Quick start",
    body: () => (
      <>
                <P>
                  Set up, make a project, and run it: about a minute. Open a terminal in the folder where you keep your
                  projects.
                </P>
                <SetupTabs
                  thenTitle="Make a project and run it"
                  then={`spidder new my-app             # makes the folder my-app
cd my-app
spidder dev                    # http://127.0.0.1:8000/, reloads on save`}
                />
                <P>
                  With uv you can also skip activating, inside a project: <C>uv run spidder dev</C> makes a{" "}
                  <C>.venv</C> in the project and installs spidder into it, because the <C>pyproject.toml</C> that{" "}
                  <C>spidder new</C> writes lists spidder as a dependency.
                </P>
                <P>
                  Open <C>app.py</C>, change some text, save, and the browser reloads with it. A compile error replaces
                  the page with the compiler&apos;s report, pointing at your Python line, until you fix it. To find the
                  line that makes a part of the page, press <C>Alt+X</C> and click it: see{" "}
                  <A href="/docs/inspect">From the page to your Python</A>.
                </P>
                <P>When it&apos;s ready to ship:</P>
                <CodeBlock
                  lang="bash"
                  title="Terminal"
                  code={`spidder build
# Built dist/ from app.py:
#   app.js (24.9 KB, 7.1 KB gzipped)
#   styles.css (27.4 KB)
#   index.html`}
                />
                <P>
                  <C>dist/</C> is a finished static site: put it on any static host, or open it with{" "}
                  <C>python3 -m http.server -d dist</C>. Nothing in it calls a CDN, and the build itself downloads
                  nothing: Tailwind comes inside spidder. <A href="/docs/projects">Projects and
                  builds</A> explains each file.
                </P>
                <Callout kind="tip" title="In VS Code, Cursor or VSCodium">
                  Install the spidder extension: errors as you type with quick fixes, what each value updates, Tailwind
                  completion, a live preview beside the code, and your tests with a click.{" "}
                  <A href="/docs/vscode">The VS Code extension</A> shows how to use each.
                </Callout>
                <H3>Using a component in your own page</H3>
                <P>
                  A compiled file is an ES module that exports each component as a function. To put one in a page you
                  already have, compile it and call the runtime&apos;s <C>mount</C>:
                </P>
                <CodeBlock lang="bash" title="Terminal" code={`spidder counter.py --out-dir dist    # dist/counter.js and dist/runtime.js`} />
                <CodeBlock
                  lang="tsx"
                  title="dist/index.html"
                  code={`<div id="app"></div>
<script type="module">
  import { mount } from "./runtime.js";
  import { Counter } from "./counter.js";

  const unmount = mount(Counter, document.getElementById("app"));
</script>`}
                />
                <P>
                  <C>mount</C> returns a function. Calling <C>unmount()</C> stops every effect in the app and removes
                  its nodes. A <A href="/docs/release">release bundle</A> exports <C>mount</C> itself, so there it is{" "}
                  <C>import {"{ mount, Counter }"} from &quot;./counter.js&quot;</C>.
                </P>
      </>
    ),
  },
  vscode: {
    title: "The VS Code extension",
    body: () => (
      <>
                <P>
                  The spidder extension puts what spidder knows about your app into the editor. It underlines spidder&apos;s
                  errors as you type, with a one-click fix for a misspelled name, shows above each value what it updates on
                  the page, completes Tailwind classes, shows your app beside the code, stops at breakpoints on your Python,
                  and runs your tests. It works in VS
                  Code, and in Cursor, VSCodium and other editors that install from Open VSX.
                </P>
                <Table
                  head={["Feature", "What you see", "Needs spidder"]}
                  rows={[
                    [<A key="a" href="#problems">Problems as you type</A>, "spidder's errors and warnings underlined where they are, and in the Problems panel", "0.14.0 (as you save: 0.10.0)"],
                    [<A key="a" href="#quick-fixes">Quick fixes</A>, <>A misspelled name gets <Strong key="b">Change to <C>count</C></Strong></>, "0.13.0"],
                    [<A key="a" href="#values">What each value updates</A>, "A line above each component and value, saying what it writes on the page", "0.13.0"],
                    [<A key="a" href="#tailwind">Tailwind classes</A>, <>Completion in <C key="b">className</C>, with colours, and each class&apos;s CSS</>, "None"],
                    [<A key="a" href="#preview">Preview</A>, "Your app in a panel beside the code, updated as you save", "0.10.0"],
                    [<A key="a" href="#debugging">Debugging</A>, "The app stops at a breakpoint on a line of your Python, with its values", "0.15.0 (helpers and elements: 0.10.0)"],
                    [<A key="a" href="#tests">Tests</A>, <>Each <C key="b">def test_</C> with a ▶ to run it, and a failure at its line</>, "0.11.0"],
                    [<A key="a" href="#new-app">New app and Get started</A>, <><C key="b">spidder new</C> from the editor, and a walkthrough</>, "0.10.0"],
                  ]}
                />
                <H3 id="install">Install</H3>
                <P>
                  In VS Code, open the Extensions view (<C>Ctrl+Shift+X</C>, or <C>Cmd+Shift+X</C> on a Mac), search for{" "}
                  <Strong>spidder</Strong> and install it. Or from a terminal:
                </P>
                <CodeBlock lang="bash" title="Terminal" code={`code --install-extension spidder.spidder`} />
                <P>
                  It is on the <A href={site.vscode}>VS Code Marketplace</A>, and on <A href={site.openVsx}>Open VSX</A>{" "}
                  for Cursor, VSCodium and other editors that install from there: search for spidder in their Extensions
                  view. It is free and open source, at <A href={site.vscodeRepo}>spidder-dev/vscode</A>, and collects no
                  data.
                </P>
                <P>
                  It runs the <C>spidder</C> your project uses, so install spidder as the{" "}
                  <A href="/docs/quick-start">Quick start</A> does. The latest has every feature:
                </P>
                <CodeBlock lang="bash" title="Terminal" code={`pip install -U spidder`} />
                <P>It looks for spidder in this order, and uses the first it finds:</P>
                <List ordered>
                  <li>
                    the <C>spidder.path</C> setting, if you set one;
                  </li>
                  <li>
                    a <C>.venv</C>, <C>venv</C> or <C>env</C> folder in your app&apos;s folder or any folder above it, the
                    nearest first, so the one the Quick start makes beside your projects is found;
                  </li>
                  <li>
                    the <C>spidder</C> on your <C>PATH</C>.
                  </li>
                </List>
                <P>
                  If it finds none, or one too old, it says so once, with how to fix it. Run{" "}
                  <Strong>spidder: Check spidder is installed</Strong> from the Command Palette to see which one it uses.
                </P>
                <H3 id="new-app">New app and Get started</H3>
                <P>
                  New to spidder? Open the Command Palette (<C>Ctrl+Shift+P</C>, or <C>Cmd+Shift+P</C> on a Mac) and run{" "}
                  <Strong>spidder: Get started</Strong>. It is a walkthrough that installs spidder, makes an app, and
                  shows you the preview, the checks and the tests, one step at a time. It is also on the Welcome page.
                </P>
                <P>
                  <Strong>spidder: New app</Strong> asks where to make the app and what to call it, runs{" "}
                  <C>spidder new</C>, and opens <C>app.py</C> with the preview beside it. A name that is not a Python
                  project&apos;s, or a folder already in use, is refused before anything runs.
                </P>
                <H3 id="problems">Problems as you type</H3>
                <P>
                  As you type in a file of your app, spidder checks it and underlines every error and warning where it is,
                  a moment after you stop typing, before you save, with the same message <C>spidder build</C> would give.
                  They are listed in the Problems panel too, and the status bar shows a tick, or the number of errors:
                  click it to open the panel.
                </P>
                <P>
                  The whole app is checked, not just the file you are in: the entry file and every file it imports. Rename
                  a component in <C>components/card.py</C> and the error shows in <C>app.py</C>, which uses it, before
                  you save either.
                </P>
                <P>
                  That includes files in a folder outside the app that it imports from, named in its{" "}
                  <C>pyproject.toml</C> as <C>paths = [&quot;../shared&quot;]</C> (see{" "}
                  <A href="/docs/imports#paths">Multiple files</A>): rename a component in{" "}
                  <C>shared/cards.py</C> and the app&apos;s files show it as you type. If two apps open in the editor
                  share the folder, the first by folder name checks it, so each problem shows once; the other app sees
                  the change when the file is saved. This needs spidder 0.16.0 and the extension&apos;s 0.5.1.
                </P>
                <P>
                  This needs spidder 0.14.0 or later, which has <A href="/docs/check#editors">spidder lsp</A>: the
                  extension starts one for each app, with the app&apos;s own spidder. With an older spidder it runs{" "}
                  <A href="/docs/check">spidder check</A> when you open or save a file instead. To switch, run{" "}
                  <C>pip install -U spidder</C> and reload the window (<Strong>Developer: Reload Window</Strong>).
                </P>
                <P>
                  Only spidder code is checked: the files of an app whose <C>pyproject.toml</C> has a{" "}
                  <C>[tool.spidder]</C> section, as <C>spidder new</C> makes, and any other Python file that imports
                  spidder. A Flask or Django file beside your app is left alone. Python&apos;s own type errors are
                  Pylance&apos;s job, and it does them alongside.
                </P>
                <H3 id="quick-fixes">Quick fixes</H3>
                <P>
                  Write <C>coutn</C> where you meant <C>count</C>: spidder underlines it, and works out what in scope it
                  is closest to. Put the cursor on it and press <C>Ctrl+.</C> (<C>Cmd+.</C> on a Mac), or click
                  the light bulb, and choose <Strong>Change to <C>count</C></Strong>. In a terminal,{" "}
                  <C>spidder check</C> ends the same error with <C>help: did you mean `count`?</C>.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`@component
def Counter():
    count, set_count = state(0)
    return button(f"{coutn}", on_click=lambda: set_count(count + 1))
    #                ~~~~~ \`coutn\` is not defined in this component
    #                      Ctrl+. → Change to \`count\``}
                />
                <P>
                  The same goes for a prop a component doesn&apos;t take, an element (<C>buton</C>), a component (
                  <C>Crad</C>), a state setter (<C>set_cuont</C>), and a name you import from your own file, from{" "}
                  <C>spidder.ui</C> or from <C>spidder.testing</C>. Only a close match is offered, and only a name in
                  scope where you wrote it. The fix is offered until you change the word yourself.
                </P>
                <H3 id="values">What each value updates</H3>
                <P>
                  Above each component, and each value in it that can change, a line says what the value writes on the
                  page when it changes. In the editor they are small grey lines between your own; here they are shown as
                  comments:
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py, in the editor"
                  code={`# Counter: 1 live value · 1 wire · 1 node built once
@component
def Counter():
    # count → text in <button>
    count, set_count = state(0)
    return button(f"{count}", on_click=lambda: set_count(count + 1))`}
                />
                <P>
                  That is everything that happens when <C>count</C> changes: one text node is written. No component runs
                  again and nothing is compared; spidder decided it when it compiled. Click a value&apos;s line to see each
                  place it writes. A value that writes nothing says so: <C>not used</C>, <C>never read</C>, or read only
                  by event handlers.
                </P>
                <P>
                  The lines come from <C>spidder explain --json</C>, run when you open or save a component file, and
                  stay above their line while you type. The <A href="/docs/learn/wires">Wires chapter</A> explains what a
                  wire is. Turn them off with the <C>spidder.codeLens</C> setting.
                </P>
                <H3 id="tailwind">Tailwind classes</H3>
                <P>
                  In <C>className=&quot;...&quot;</C>, Tailwind classes complete as you type. Colours show a swatch, and
                  the class you pick shows its CSS; hover over a class in your code to see it too. Variants complete (
                  <C>hover:</C>, <C>md:</C>, <C>dark:</C>, <C>group-hover:</C>), and so does an opacity after a{" "}
                  <C>/</C>, as in <C>bg-red-500/50</C>.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`button("Save", className="rounded-lg bg-accent px-4 py-2 hover:bg-accent-strong")
p(msg, className="text-sm text-red-600" if failed else "text-sm text-zinc-500")`}
                />
                <P>
                  Any string of the value completes, so both sides of a conditional do, and a string joined on with{" "}
                  <C>+</C>. The classes come from Tailwind itself, the same version spidder builds with, with
                  spidder&apos;s theme: <C>bg-accent</C> and its shades, and <C>spidder.ui</C>&apos;s animations. Set{" "}
                  <C>accent</C> in your <C>pyproject.toml</C> and the <C>bg-accent</C> swatch shows your colour (
                  <A href="/docs/styling">Styling</A> says how). Tailwind comes with the extension, so this works with no
                  network and before spidder is installed.
                </P>
                <P>
                  The list opens after a quote, a space, <C>:</C>, <C>-</C> or <C>/</C>. Anywhere else in a class, press{" "}
                  <C>Ctrl+Space</C>. Classes in other strings, such as <C>base = &quot;px-4&quot;</C>, don&apos;t
                  complete. If you use Tailwind&apos;s own extension instead, turn this off with the{" "}
                  <C>spidder.tailwind</C> setting.
                </P>
                <H3 id="preview">Preview</H3>
                <P>
                  Click the preview button in the title bar of a file of your app (or run{" "}
                  <Strong>spidder: Open preview</Strong>) to see the app in a panel beside the code. Save a file and the
                  preview updates; if the app doesn&apos;t compile, the preview shows the error until you fix it. Above the
                  app:
                </P>
                <List>
                  <li>
                    <Strong>Reload</Strong> loads the app again from the start;
                  </li>
                  <li>
                    <Strong>Full</Strong>, <Strong>Tablet</Strong> and <Strong>Phone</Strong> show it as wide as the panel,
                    768 or 390 pixels wide;
                  </li>
                  <li>
                    <Strong>Open in browser</Strong> opens the same app in your own browser.
                  </li>
                </List>
                <P>
                  The preview runs a <C>spidder dev</C> of its own on a free port, so it doesn&apos;t get in the way of one
                  you run yourself. Closing the panel stops it. It works in a Codespace too.
                </P>
                <H3 id="debugging">Debugging</H3>
                <P>
                  Set a breakpoint on a line of your Python: click left of its line number. Then run{" "}
                  <Strong>spidder: Debug app</Strong>, from the Command Palette or the Run menu in the title bar of a file
                  of your app. Your app opens in Chrome, and VS Code&apos;s debugger stops at the breakpoint, on that line
                  of your <C>.py</C> file. New in the extension&apos;s 0.5.0.
                </P>
                <Table
                  head={["A breakpoint on", "Stops"]}
                  rows={[
                    ["A statement in a helper function", "Each time it runs"],
                    ["An element", "When it is built"],
                    [<>A lambda, such as <C key="a">on_click=lambda: set_count(count + 1)</C>, or one passed to a component</>, "Each time it is called, such as on each click"],
                    [<>A computed value, such as <C key="a">twice = doubled(count)</C></>, "When it is first worked out, and each time what it reads changes"],
                    [<><C key="a">on_mount</C>, <C key="b">on_cleanup</C>, <C key="c">every</C>, <C key="d">after</C></>, "When they run"],
                  ]}
                />
                <P>
                  Paused there, the Variables view shows your names. A value made with <C>state()</C> shows as{" "}
                  <C>Signal {"{"}value: 3, ...{"}"}</C>: its <C>value</C> is what it holds now. A breakpoint in a file in
                  a folder of your app, such as <C>components/card.py</C>, works the same way.
                </P>
                <P>
                  Lambdas, computed values and <C>on_mount</C> stop where they run with spidder 0.15.0 or later; with an
                  older spidder they stop only when the page is built, and the extension says so. A line that shows
                  changing text, such as <C>p(f&quot;Count: {"{"}count{"}"}&quot;)</C>, stops when the element is built,
                  not each time the text changes: to stop on a change, put the breakpoint on the lambda or the computed
                  value that makes it. Debug app runs a <C>spidder dev</C> of its own, on a free port, and stopping the
                  debugging stops it. It uses VS Code&apos;s built-in JavaScript debugger, which needs Chrome installed.
                </P>
                <H3 id="tests">Tests</H3>
                <P>
                  The extension finds your app&apos;s <A href="/docs/testing">tests</A>, the <C>def test_</C> functions
                  in <C>test_*.py</C> and <C>*_test.py</C> files that import <C>spidder.testing</C>, and lists them in the
                  Testing view (the flask in the Activity Bar). Each test has a ▶ beside its <C>def</C>: click it to run
                  that test. In the Testing view, the ▶ beside a file runs all its tests, and the one at the top runs them
                  all, with <C>spidder test</C> in a browser with no window.
                </P>
                <P>
                  A test that passes gets a tick. One that fails gets a cross, and the line that failed shows what was
                  asserted and what the page showed. A test file that doesn&apos;t compile shows the error at its line.
                  Right-click a ▶ and choose <Strong>Debug Test</Strong> (Run in your browser) to open the tests in your
                  own browser with <C>spidder test --open</C>, and watch the page each test makes.
                </P>
                <H3 id="commands">Commands</H3>
                <P>
                  In the Command Palette (<C>Ctrl+Shift+P</C>, or <C>Cmd+Shift+P</C> on a Mac), type spidder:
                </P>
                <Table
                  head={["Command", "What it does"]}
                  rows={[
                    ["spidder: New app", <><C key="a">spidder new</C> in the folder you pick, then opens the app with its preview</>],
                    ["spidder: Get started", "The walkthrough: install spidder, make an app, preview it, check it, test it"],
                    ["spidder: Check spidder is installed", "Says which spidder the editor runs, and its version"],
                    ["spidder: Open preview", "Your app in a panel beside the code"],
                    ["spidder: Debug app", "Your app in Chrome under VS Code's debugger, stopping at breakpoints on your Python"],
                    ["spidder: Start dev server", <><C key="a">spidder dev</C> in a terminal, reloading as you save</>],
                    ["spidder: Build", <><C key="a">spidder build</C> in a terminal: <C key="b">dist/</C>, ready to put online</>],
                    ["spidder: Explain this file", <><C key="a">spidder explain</C> beside the file</>],
                    ["spidder: Check app", "Checks every spidder app open now, and opens the Problems panel"],
                    ["spidder: Run tests", "Runs every test, and opens the Testing view"],
                    ["spidder: Run tests in this file", "Saves the file and runs its tests"],
                  ]}
                />
                <P>
                  Snippets too: type <C>component</C>, <C>state</C>, <C>fetch</C>, <C>router</C>, <C>spidder-app</C>,{" "}
                  <C>test</C> or <C>spidder-test-file</C> in a Python file and pick it from the list.
                </P>
                <H3 id="settings">Settings</H3>
                <Table
                  head={["Setting", "Default", "What it does"]}
                  rows={[
                    [<C key="a">spidder.path</C>, "empty", "The spidder command to run, if not the one found as above"],
                    [<C key="a">spidder.checkOnSave</C>, <C key="b">true</C>, "Check spidder code: as you type with spidder 0.14.0 or later, else when a file is opened or saved"],
                    [<C key="a">spidder.codeLens</C>, <C key="b">true</C>, "Show above each value what it updates"],
                    [<C key="a">spidder.tailwind</C>, <C key="b">true</C>, <>Complete Tailwind classes in <C key="c">className</C>, and show their CSS on hover</>],
                  ]}
                />
                <Callout kind="note" title="What comes from saved files">
                  Problems show as you type, with spidder 0.14.0 or later. The lines above each value and the preview come
                  from your saved files, and change when you save. Each check&apos;s line, with how long it took, is in
                  the Output panel, under spidder language server.
                </Callout>
      </>
    ),
  },
  projects: {
    title: "Projects and builds",
    body: () => (
      <>
                <P>
                  <C>spidder new my-app</C> makes this folder. Everything in it is yours to change:
                </P>
                <CodeBlock
                  lang="bash"
                  title="my-app/"
                  code={`my-app/
├── app.py              the app: its last component is the one mounted
├── components/
│   └── counter.py      a component app.py imports
├── tests/
│   └── test_counter.py the counter's tests: spidder test runs them
├── public/             images and other files, copied into the build as they are
│   └── spidder-logo.svg
├── pyproject.toml      the project's settings, under [tool.spidder]
├── AGENTS.md           a short guide to spidder, for an AI tool
├── CLAUDE.md           one line that reads it in for Claude Code
└── .gitignore          keeps dist/, __pycache__/ and .venv/ out of git`}
                />
                <P>
                  The starter app is a welcome page: the spidder logo, the counter from <C>components/counter.py</C>{" "}
                  running beside its code, and links to these docs. It shows a component imported from another file and
                  an image from <C>public/</C>. Change it, or replace it with your app. For ready-made buttons, fields and
                  dialogs, import them from the <A href="/docs/library">component library</A>.
                </P>
                <Table
                  head={["Command", "What it does"]}
                  rows={[
                    [<C key="a">spidder dev</C>, <>Serves the app at <C key="b">http://127.0.0.1:8000/</C>, and <C key="c">public/</C> beside it. Saving any file recompiles and reloads the tab, keeping each <C key="d">state()</C>&apos;s value.</>],
                    [<C key="a">spidder build</C>, <>Writes <C key="b">dist/</C>: a page, one minified bundle, the CSS your classes use, and <C key="c">public/</C>.</>],
                    [<C key="a">spidder explain</C>, "Prints each live value and the nodes it writes."],
                    [<C key="a">spidder test</C>, <>Runs the tests in <C key="b">tests/</C> in a browser on your machine. See <A key="c" href="/docs/testing">Testing</A>.</>],
                  ]}
                />
                <P>
                  Inside a project, these commands read the entry file from <C>pyproject.toml</C>. Outside one, name the
                  file: <C>spidder dev counter.py</C> and <C>spidder build counter.py</C> work on a single file with no
                  project at all.
                </P>
                <H3 id="ai">With an AI tool</H3>
                <P>
                  Most AI coding tools have seen little spidder. So a new project has a guide for them,{" "}
                  <C>AGENTS.md</C>. It says what is different in spidder, sends the tool to{" "}
                  <A href="/docs/cli#docs">spidder docs</A> for the rest, and asks it to run <C>spidder check</C>,{" "}
                  <C>spidder test</C> and <C>spidder build</C> before it says the app is done. New in 0.24.0.
                </P>
                <P>For a project you already have, run this in its folder:</P>
                <CodeBlock lang="bash" title="Terminal" code={`spidder agents`} />
                <P>
                  It writes <C>AGENTS.md</C> and <C>CLAUDE.md</C>, or adds to the ones you have. What you wrote stays:
                  spidder&apos;s part of <C>AGENTS.md</C> is between two comments, and only that part is ever replaced.
                  Run it again after you upgrade spidder, to bring the guide up to date.
                </P>
                <H3>Settings in pyproject.toml</H3>
                <CodeBlock
                  lang="bash"
                  title="pyproject.toml"
                  code={`[tool.spidder]
entry = "app.py"                  # the file spidder dev and spidder build start from
# api = "http://127.0.0.1:5000"   # spidder dev forwards /api/ here
# api-path = "/shop"              # forward this path instead of /api/
# accent = "blue-600"             # spidder.ui's accent colour
# title = "Team directory"        # the page's title: the tab, search results, link previews
# description = "Find anyone."    # a sentence about it, for the same
# base = "/myapp/"                # the folder the site is served from
# host = "netlify"                # where spidder deploy puts the app
# project = "notes"               # the Cloudflare Pages project
# domain = "notes.surge.sh"       # the Surge domain
# inspect = "alt+i"               # the shortcut that shows the Python of a part of the page
# editor = "cursor"               # the editor its links open`}
                />
                <Table
                  head={["Setting", "Default", "What it does"]}
                  rows={[
                    [<C key="a">entry</C>, <C key="b">&quot;app.py&quot;</C>, "The file the commands start from, when you don't name one."],
                    [<C key="a">api</C>, "none", <>Where <C key="b">spidder dev</C> forwards <C key="c">/api/</C> requests. See <A key="d" href="/docs/sending">Sending data</A>.</>],
                    [<C key="a">api-path</C>, <C key="b">&quot;/api/&quot;</C>, <>The path <C key="c">spidder dev</C> forwards, for a backend whose addresses don&apos;t start with <C key="d">/api/</C>. New in 0.23.9. See <A key="e" href="/docs/fastapi#path">A FastAPI backend</A>.</>],
                    [<C key="a">accent</C>, "near-black", <>The colour of <C key="b">spidder.ui</C>: a Tailwind colour such as <C key="c">&quot;blue-600&quot;</C>, or any CSS colour such as <C key="e">&quot;#2563eb&quot;</C>. New in 0.4.0. See <A key="d" href="/docs/library#customising">Customising the library</A>.</>],
                    [<C key="a">title</C>, <>the project&apos;s <C key="b">name</C></>, <>The page&apos;s title, written into the built page for the browser tab, search results and link previews. <C key="c">spidder new</C> writes one from the folder&apos;s name. New in 0.20.1. See <A key="d" href="/docs/pages#head">Pages</A>.</>],
                    [<C key="a">description</C>, "none", <>A sentence about the page, for search results and link previews. Without it, none is written. New in 0.20.1.</>],
                    [<C key="a">base</C>, <C key="b">&quot;/&quot;</C>, <>The folder the site is served from, such as <C key="c">&quot;/myapp/&quot;</C>. New in 0.6.0. See <A key="d" href="/docs/pages#online">Pages</A>.</>],
                    [<C key="a">host</C>, <C key="b">&quot;github&quot;</C>, <>Where the app goes online: <C key="c">github</C>, <C key="e">netlify</C>, <C key="f">vercel</C>, <C key="g">cloudflare</C> or <C key="h">surge</C>. <C key="i">spidder build</C> writes what that host needs for an app with pages, and <C key="j">spidder deploy</C> puts the app there. New in 0.6.0.</>],
                    [<C key="a">project</C>, "the folder's name", <>The Cloudflare Pages project <C key="b">spidder deploy</C> uploads to. From 0.19.0.</>],
                    [<C key="a">domain</C>, "Surge picks one", <>The Surge domain <C key="b">spidder deploy</C> uploads to, such as <C key="c">&quot;notes.surge.sh&quot;</C>. From 0.19.0.</>],
                    [<C key="a">inspect</C>, <C key="b">&quot;alt+x&quot;</C>, <>The shortcut that shows which Python makes a part of the page, or <C key="c">false</C> for none. New in 0.24.0. See <A key="d" href="/docs/inspect">From the page to your Python</A>.</>],
                    [<C key="a">editor</C>, <C key="b">&quot;vscode&quot;</C>, <>The editor its links open. New in 0.24.0. See <A key="c" href="/docs/inspect#settings">the names it takes</A>.</>],
                  ]}
                />
                <H3>What spidder build writes</H3>
                <Table
                  head={["File", "What it is"]}
                  rows={[
                    [<C key="a">index.html</C>, <>A page with a <C key="b">&lt;div id=&quot;app&quot;&gt;</C> that mounts the entry file&apos;s last component, or the one named by <C key="c">--component</C>, and the page&apos;s <A key="d" href="/docs/pages#head">title and description</A></>],
                    [<C key="a">app.js</C>, <>The <A key="b" href="/docs/release">release bundle</A>: your app, the files it imports and the runtime it uses, in one file</>],
                    [<C key="a">styles.css</C>, <>Only the Tailwind classes your files use. See <A key="b" href="/docs/styling">Styling</A>.</>],
                    ["everything in public/", "Copied as it is"],
                    [<><C key="a">404.html</C>, <C key="b">_redirects</C>, …</>, <>For an app with a <C key="c">Router</C>: what the host needs to show it at every path. See <A key="d" href="/docs/pages#online">Pages</A>.</>],
                    [<C key="a">.spidder-files</C>, "The list of the files this build wrote"],
                  ]}
                />
                <P>
                  Before it writes, a build removes the files the last one listed in <C>.spidder-files</C>, so a page or
                  file you deleted doesn&apos;t stay in <C>dist/</C>. It never removes a file it didn&apos;t write, such
                  as a <C>CNAME</C> you put there, and it removes nothing when the app doesn&apos;t compile. From 0.19.0.
                </P>
                <P>
                  It prints each file&apos;s size, and the bundle&apos;s gzipped size, which is close to what a host
                  sends. <C>--out-dir DIR</C> writes somewhere else, and <C>--no-css</C> skips the CSS when you style
                  the app another way.
                </P>
                <Callout kind="warning" title="Old files stay in dist/">
                  <C>spidder build</C> writes its files over the old ones but deletes nothing, so a file you removed from{" "}
                  <C>public/</C> is still in <C>dist/</C>. Delete <C>dist/</C> before a build you&apos;re going to
                  ship.
                </Callout>
      </>
    ),
  },
  inspect: {
    title: "From the page to your Python",
    body: ({ inspectPy }) => (
      <>
                <P>
                  Something on the page looks wrong. Which line makes it, and what changed it? On the page{" "}
                  <C>spidder dev</C> serves, press <C>Alt+X</C> (<C>Option+X</C> on a Mac) and click it. A box answers
                  both. New in 0.24.0.
                </P>
                <P>Here is a small cart, in <C>app.py</C>:</P>
                <CodeBlock lang="python" title="app.py" code={inspectPy} mark={[17]} />
                <P>
                  Its Clear button is greyed out. Press <C>Alt+X</C>, click the button, then <Strong>More</Strong>:
                </P>
                <figure className="my-6 overflow-hidden rounded-xl border border-white/10 bg-[#fff]">
                  <Image
                    src="/media/inspect.webp"
                    width={1280}
                    height={1000}
                    alt="The cart in the browser with its Clear button outlined, and a box beside it: Button from app.py line 17. Greyed out because count is 0. Clicking it sets count. Changes when count changes."
                    className="mx-auto h-auto w-full max-w-[640px]"
                  />
                </figure>
                <P>
                  The button is greyed out because <C>count</C> is <C>0</C>, as line 9 starts it. Add a lamp, on line
                  16, changes that.
                </P>
                <H3 id="box">What the box shows</H3>
                <List>
                  <li>
                    <Strong>The line</Strong> that makes the part, in your own code. A <C>Button</C> from{" "}
                    <C>spidder.ui</C> leads to the line where you call it, not into the library.
                  </li>
                  <li>
                    <Strong>In a sentence</Strong>, what changes the part, and what a click on it does. A greyed-out
                    button says why.
                  </li>
                  <li>
                    <Strong>Open in editor</Strong> opens the line in VS Code, as does each line number in the box.
                  </li>
                  <li>
                    <Strong>More</Strong> shows each value the part uses: what it is now, what it is worked out from, and
                    what on the page changes it. For a button, it shows what a click updates.
                  </li>
                  <li>
                    <Strong>Parent</Strong> goes to the element the part is in.
                  </li>
                </List>
                <P>
                  Esc, or the cross, closes it. The app works as usual beside the box, and the values in it follow the
                  app: add a lamp, and <C>count is 0</C> becomes <C>count is 1</C>.
                </P>
                <H3 id="settings">Another shortcut, another editor</H3>
                <P>
                  Both are settings in <C>pyproject.toml</C>. Start <C>spidder dev</C> again after you change them.
                </P>
                <CodeBlock
                  lang="bash"
                  title="pyproject.toml"
                  code={`[tool.spidder]
inspect = "alt+i"     # another shortcut, or false to turn it off
editor = "cursor"     # which editor the links open`}
                />
                <List>
                  <li>
                    <C>inspect</C> is one letter or digit with <C>ctrl</C>, <C>alt</C> (Option) or <C>cmd</C>, and{" "}
                    <C>shift</C> if you like. A browser keeps some shortcuts for itself, such as <C>Ctrl+T</C>, and a page
                    never gets those.
                  </li>
                  <li>
                    <C>editor</C> is <C>vscode</C>, <C>vscode-insiders</C>, <C>vscodium</C>, <C>cursor</C>,{" "}
                    <C>windsurf</C>, <C>antigravity</C>, <C>kiro</C>, <C>trae</C>, <C>zed</C>, <C>pycharm</C> or{" "}
                    <C>idea</C>.
                  </li>
                  <li>
                    For another editor, write the link it opens files with, and say where the file and the line go:{" "}
                    <C>{"emacs://open?url=file://{file}&line={line}"}</C>.
                  </li>
                </List>
                <Callout kind="tip" title="Each with their own editor">
                  The project&apos;s file is shared by your team. For your own editor, set <C>SPIDDER_EDITOR</C> in your
                  environment, such as <C>SPIDDER_EDITOR=zed</C>. It comes before the project&apos;s setting.
                </Callout>
                <H3 id="safe">Only for you</H3>
                <P>
                  All of this is only in <C>spidder dev</C>, and the page looks as usual until you press the shortcut. What{" "}
                  <C>spidder build</C> writes holds none of it. &quot;Open in editor&quot; is a link that your browser hands
                  to the editor. The server opens nothing, so no other website can make it open a file.
                </P>
                <P>
                  To stop the app on a line and look around, use a breakpoint: see{" "}
                  <A href="/docs/vscode#debugging">Debugging</A>. To see what each value updates without running the app,
                  use <C>spidder explain</C>: see <A href="/docs/cli">the CLI</A>.
                </P>
      </>
    ),
  },
  styling: {
    title: "Styling with Tailwind",
    body: () => (
      <>
                <P>
                  spidder needs no CSS of its own. <C>className</C> takes any class names, and the examples and the{" "}
                  <A href="/docs/library">component library</A> use Tailwind, so both commands set Tailwind up for you.
                  If you&apos;d rather not write classes, see{" "}
                  <A href="/docs/styling-without-tailwind">Styling without Tailwind</A>.
                </P>
                <Table
                  head={["", "How Tailwind gets there"]}
                  rows={[
                    [<C key="a">spidder dev</C>, "Tailwind's in-browser compiler, which ships inside spidder and the dev server serves: no connection needed"],
                    [<C key="a">spidder build</C>, <>The real Tailwind compiler reads your files and writes <C key="b">styles.css</C> with only the classes they use</>],
                  ]}
                />
                <P>
                  Tailwind 4.3.5 comes inside spidder, so there is nothing else to install and nothing to download. Even
                  the first build works offline or behind a company firewall, in a fraction of a second. From 0.24.4;
                  before it, the first build downloaded Tailwind&apos;s program, about 100 MB.
                </P>
                <Table
                  head={["To", "Do"]}
                  rows={[
                    ["Build with Tailwind's own program", <C key="a">SPIDDER_TAILWIND=/path/to/tailwindcss spidder build</C>],
                    ["Use no Tailwind at all", <C key="a">spidder build --no-css</C>],
                  ]}
                />
                <H3 id="tailwind-inside">The same CSS as Tailwind&apos;s own program</H3>
                <P>
                  spidder runs Tailwind&apos;s own code, so a build writes the same CSS as{" "}
                  <A href="https://github.com/tailwindlabs/tailwindcss/releases/tag/v4.3.5">
                    Tailwind&apos;s standalone program
                  </A>
                  , byte for byte. spidder&apos;s tests compare the two on Windows, macOS and Linux, with 218 apps and
                  126,193 class names. If your CSS ever looks different, download that program and set{" "}
                  <C>SPIDDER_TAILWIND</C> to its path, as in the table above.
                </P>
                <P>
                  Most builds take as long with either, or a little less with spidder. A very large app takes longer: with
                  3,000 different class names, 0.3 to 0.7 seconds more, or up to 2 on an Intel Mac.
                </P>
                <Callout kind="note" title="Upgrading from 0.24.3 or older">
                  The program an older spidder downloaded stays on your computer until you delete it. It is in{" "}
                  <C>~/.cache/spidder</C> on Linux, <C>~/Library/Caches/spidder</C> on macOS and{" "}
                  <C>%LOCALAPPDATA%\spidder</C> on Windows. <C>SPIDDER_CACHE_DIR</C>, which kept it somewhere else, has no
                  work left: a build warns about it, so take it out. If your CI saves that folder between runs, it no longer
                  needs to.
                </Callout>
                <H3>Write class names whole</H3>
                <P>
                  Tailwind finds classes by looking for complete names in your files. A name put together from pieces,
                  like <C>f&quot;bg-{"{tone}"}-100&quot;</C>, isn&apos;t there to find, so the build would have no CSS
                  for it. <C>spidder build</C> catches this and warns, with the line:
                </P>
                <CodeBlock
                  lang="bash"
                  title="spidder build status.py"
                  code={`warning: status.py:7: a class name in \`Status\` is put together from pieces (\`bg-\`...), so Tailwind cannot find it and a production build will have no CSS for it. Write each class whole, e.g. \`"bg-green-100" if ok else "bg-red-100"\``}
                />
                <P>
                  The dev server&apos;s Tailwind does style those classes, because it runs in the browser and looks at
                  the page. So a class like that works in development and goes missing in production: read the warning.
                </P>
                <H3 id="misspelled">A misspelled class name</H3>
                <P>
                  <C>bg-bleu-500</C> is a class name like any other to a browser, so the page shows no error, only an
                  element without its background. <C>spidder check</C>, <C>spidder dev</C>, <C>spidder build</C> and your
                  editor warn about it, and name the class that was meant. From 0.24.7.
                </P>
                <CodeBlock
                  lang="bash"
                  title="spidder check"
                  code={`warning: app.py:12: Tailwind has no class \`bg-bleu-500\`, did you mean \`bg-blue-500\`?
warning: app.py:15: Tailwind has \`h-12\`, but not with \`dm:\` before it, so \`dm:h-12\` gives no style`}
                />
                <P>
                  A class of your own, such as <C>row</C> or <C>btn-primary</C>, gives no style in Tailwind either, and gets
                  no warning: only a name that is one slip from one of Tailwind&apos;s does, or one with a <C>:</C>, which
                  only Tailwind&apos;s names have. With <C>SPIDDER_TAILWIND</C> set there is no such warning.
                </P>
      </>
    ),
  },
  "styling-without-tailwind": {
    title: "Styling without Tailwind",
    body: ({ stylesPy }) => (
      <>
                <P>
                  You don&apos;t have to write classes. Give an element&apos;s <C>style=</C> a Python dict, with CSS&apos;s
                  own names and values. New in 0.24.9. This card has no class at all:
                </P>
                <CodeBlock lang="python" title="card_maker.py" code={stylesPy} />
                <P>Drag the slider and pick a colour. Each one changes only the styles that read it:</P>
                <LiveExample src="/live/docs_styles.js" exportName="CardMaker" title="card_maker.py, compiled and running" />

                <H3 id="names">Names and values</H3>
                <Table
                  head={["You write", "The page gets", "Why"]}
                  rows={[
                    [<C key="a">&quot;font_size&quot;: 22</C>, <C key="b">font-size: 22px</C>, <>Names take <C key="c">_</C> or <C key="d">-</C>. React&apos;s <C key="e">&quot;fontSize&quot;</C> works too</>],
                    [<C key="a">&quot;padding&quot;: &quot;8px 16px&quot;</C>, <C key="b">padding: 8px 16px</C>, "Text goes in as it is, so any unit works"],
                    [<C key="a">&quot;opacity&quot;: 0.4</C>, <C key="b">opacity: 0.4</C>, <>A number is pixels, except where CSS takes a plain one: <C key="c">opacity</C>, <C key="d">line_height</C>, <C key="e">z_index</C>, <C key="f">font_weight</C> and others</>],
                    [<C key="a">&quot;color&quot;: &quot;red&quot; if late else None</C>, <>nothing, when <C key="b">late</C> is false</>, <><C key="c">None</C> or <C key="d">False</C> leaves a style out</>],
                    [<C key="a">&quot;--gap&quot;: &quot;12px&quot;</C>, <C key="b">--gap: 12px</C>, <>A custom property keeps its name, and its number gets no <C key="c">px</C></>],
                  ]}
                />

                <H3 id="reuse">Use a style again</H3>
                <P>
                  A style is a dict, so you share it as you share any other value. Keep it in a constant, add to it with{" "}
                  <C>**</C>, import it from another file, or let a helper choose it:
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, div, p

CARD = {"padding": 24, "border_radius": 12, "background": "white"}


def tone(late: bool) -> dict:
    return {"color": "crimson"} if late else {"color": "seagreen"}


@component
def Order(name: str, late: bool):
    return div(
        p(name, style={"font_weight": 700}),
        p("Late" if late else "On its way", style=tone(late)),
        style={**CARD, "max_width": 320},
    )


@component
def App():
    return div(Order("Lamp", late=True), Order("Desk", late=False))`}
                />
                <P>
                  From 0.24.10, <C>{'CARD | {"max_width": 320}'}</C> does the same as{" "}
                  <C>{'{**CARD, "max_width": 320}'}</C>. Both make a new dict and leave <C>CARD</C> as it was. Where the
                  two have the same name, the second one&apos;s value is used.
                </P>
                <P>
                  <Strong>Elements only.</Strong> The ready-made components in <C>spidder.ui</C> are made with Tailwind
                  classes and take <C>className=</C>. They work beside elements you style with a dict.
                </P>

                <H3 id="misspelled-style">A misspelled name</H3>
                <P>
                  A browser leaves out a style it doesn&apos;t know, and says nothing. So <C>spidder check</C>,{" "}
                  <C>spidder dev</C>, <C>spidder build</C> and your editor warn about it, and name the one that was meant:
                </P>
                <CodeBlock
                  lang="bash"
                  title="spidder check"
                  code={`warning: app.py:3: CSS has no property \`border_raduis\`, did you mean \`border_radius\`?`}
                />

                <H3 id="cannot">What a style can&apos;t do</H3>
                <P>
                  A <C>style</C> can&apos;t say what happens when someone points at the element, or on a small screen.
                  That is how CSS works, not a rule of spidder&apos;s:
                </P>
                <Table
                  head={["For", "Do"]}
                  rows={[
                    ["Pointing at it, or focus", <>Give that element a class, such as <C key="a">hover:opacity-80</C>. A class and a <C key="b">style</C> work on one element, and where both set the same thing, the <C key="c">style</C> wins</>],
                    ["A small screen", <>A class, such as <C key="a">sm:p-8</C>, or a layout that fits by itself: <C key="b">&quot;flex_wrap&quot;: &quot;wrap&quot;</C>, <C key="c">&quot;max_width&quot;: &quot;100%&quot;</C></>],
                    ["Dark mode", <>Choose the value: <C key="a">{'"background": "#18181b" if theme() == "dark" else "white"'}</C>. See <A key="b" href="/docs/dark-mode">Dark mode</A></>],
                  ]}
                />

                <H3 id="visitors">A value from a visitor</H3>
                <P>
                  In a dict, a value can set only the property it is given for. If someone types{" "}
                  <C>red; position: fixed</C> as their colour, it isn&apos;t a colour, so it does nothing. Text you put
                  together yourself, <C>{'style=f"color: {colour}"'}</C>, would do both: use a dict for anything a visitor
                  can change.
                </P>

                <H3 id="no-css">Leave out Tailwind&apos;s CSS</H3>
                <P>
                  With no classes, <C>spidder build</C> still writes Tailwind&apos;s base styles, under 2 KB compressed.
                  They take away the browser&apos;s own margins and heading sizes, so your styles start from nothing. To
                  start from the browser&apos;s look instead, build with <C>spidder build --no-css</C>. Don&apos;t do that
                  if you use anything from <C>spidder.ui</C>, which needs its classes.
                </P>
      </>
    ),
  },
  "dark-mode": {
    title: "Dark mode",
    body: () => (
      <>
                <P>
                  A page is light unless you say otherwise. Three pieces make it dark: Tailwind&apos;s <C>dark:</C>{" "}
                  classes give it the dark look, <C>set_theme()</C> switches, and <C>theme()</C> says which one is showing.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, div, h1, p, button, theme, set_theme


@component
def App():
    dark = theme() == "dark"
    return div(
        h1("Settings", className="text-xl font-semibold"),
        p("Choose how this app looks.", className="text-zinc-500 dark:text-zinc-400"),
        button(
            "Light" if dark else "Dark",
            on_click=lambda: set_theme("light" if dark else "dark"),
            className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900",
        ),
        className="min-h-screen bg-white p-8 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100",
    )`}
                />
                <Table
                  head={["", "What it does"]}
                  rows={[
                    [<C key="a">theme()</C>, <>Whether the page shows <C key="b">&quot;light&quot;</C> or <C key="c">&quot;dark&quot;</C>. Whatever reads it updates when it changes, as with a state</>],
                    [<C key="a">theme_choice()</C>, <>What the visitor chose: <C key="b">&quot;light&quot;</C>, <C key="c">&quot;dark&quot;</C> or <C key="d">&quot;auto&quot;</C>. Until they choose, it is the app&apos;s <C key="e">theme</C> setting. From 0.24.1</>],
                    [<C key="a">set_theme(choice)</C>, <>Called in a handler. It shows <C key="b">&quot;light&quot;</C> or <C key="c">&quot;dark&quot;</C>, or <C key="d">&quot;auto&quot;</C>, which follows the device&apos;s setting, even if it changes while the page is open</>],
                    [<><C key="a">dark:</C> classes</>, <>Such as <C key="b">dark:bg-zinc-900</C> and <C key="c">dark:text-zinc-100</C>: they apply while the page shows dark</>],
                    [<C key="a">theme</C>, <>Under <C key="b">[tool.spidder]</C> in <C key="c">pyproject.toml</C>: the theme a page starts in until a visitor chooses. Light by default</>],
                  ]}
                />
                <H3 id="choice">The visitor&apos;s choice is kept</H3>
                <P>
                  <C>set_theme</C> keeps the choice in the browser, so the visitor&apos;s next visit starts in it, and the
                  app&apos;s other open tabs switch with it. Each app keeps its own choice, under its title, so apps at
                  the same address don&apos;t take each other&apos;s. Every <C>spidder dev</C> runs at localhost:8000,
                  for example.
                </P>
                <P>
                  <Strong>Offering Device too?</Strong> Ask <C>theme_choice()</C> which option is picked. On{" "}
                  <C>&quot;auto&quot;</C>, <C>theme()</C> is still <C>&quot;light&quot;</C> or <C>&quot;dark&quot;</C>,
                  whichever the device has, so it can&apos;t tell Device from the other two:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/theme_picker.py"
                  code={`from spidder import component, fieldset, input, label, legend, set_theme, theme_choice

CHOICES = [("light", "Light"), ("dark", "Dark"), ("auto", "Device")]


@component
def ThemePicker():
    return fieldset(
        legend("Theme"),
        [
            label(
                input(
                    type="radio",
                    name="theme",
                    checked=theme_choice() == value,
                    on_change=lambda: set_theme(value),
                ),
                text,
                key=value,
                className="flex items-center gap-2",
            )
            for value, text in CHOICES
        ],
    )`}
                />
                <P>Until a visitor chooses, a page shows the <C>theme</C> setting:</P>
                <CodeBlock
                  lang="toml"
                  title="pyproject.toml"
                  code={`[tool.spidder]
theme = "auto"   # "light" (the default), "dark", or "auto": the device's`}
                />
                <P>
                  <Strong>A dark page never flashes white.</Strong> <C>spidder build</C> and <C>spidder dev</C> put a few
                  lines of script at the top of the page&apos;s head. They set the theme on <C>&lt;html&gt;</C>, as{" "}
                  <C>data-theme</C> and CSS <C>color-scheme</C>, before the page is drawn, so the browser draws its own
                  controls and scrollbars dark too.
                </P>
                <H3 id="classes">The dark look: dark: classes</H3>
                <P>
                  A <C>dark:</C> class applies while the page shows dark, not whenever the device is set to dark. A page
                  that never chooses dark stays light, even on a phone set to dark. (Plain Tailwind follows the
                  device&apos;s setting instead.) Give each colour you set a dark partner. The{" "}
                  <A href="/cookbook">Cookbook</A>&apos;s recipes use these pairs:
                </P>
                <Table
                  head={["For", "Light", "Dark"]}
                  rows={[
                    ["The page", <C key="a">bg-zinc-50</C>, <C key="b">dark:bg-zinc-950</C>],
                    ["A card on it", <C key="a">bg-white</C>, <C key="b">dark:bg-zinc-900</C>],
                    ["Headings", <C key="a">text-zinc-950</C>, <C key="b">dark:text-zinc-50</C>],
                    ["Quieter text", <C key="a">text-zinc-500</C>, <C key="b">dark:text-zinc-400</C>],
                    ["Borders and lines", <C key="a">border-zinc-200</C>, <C key="b">dark:border-zinc-800</C>],
                    ["A tinted note", <C key="a">bg-red-50 text-red-700</C>, <C key="b">dark:bg-red-500/10 dark:text-red-300</C>],
                    ["A dark button", <C key="a">bg-zinc-900 text-white</C>, <C key="b">dark:bg-zinc-100 dark:text-zinc-900</C>],
                  ]}
                />
                <P>
                  <A href="/components">spidder.ui</A>&apos;s components have a dark look of their own, so a page made
                  of them needs no <C>dark:</C> classes. A <C>className=</C> you give one replaces its colour in both
                  themes. Add a <C>dark:</C> class too to give dark a colour of its own:
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`Card("Plan", className="bg-amber-50")                     # amber in both themes
Card("Plan", className="bg-amber-50 dark:bg-amber-950")   # and its own in dark`}
                />
                <H3 id="theme-toggle">Ready-made: ThemeToggle</H3>
                <P>
                  <A href="/components/theme-toggle">ThemeToggle</A>, from <C>spidder.ui</C>, is the switch above as a
                  button: a moon on a light page and a sun on a dark one. Put it where your app keeps its controls,
                  such as the header:
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, header, span
from spidder.ui import ThemeToggle


@component
def Top():
    return header(
        span("Acme", className="font-semibold"),
        ThemeToggle(),
        className="flex items-center justify-between border-b border-zinc-200 px-4 py-2 dark:border-zinc-800",
    )`}
                />
                <FramedExample src="/live/components/theme_toggle/index.html" title="ThemeToggle, live" />
                <P>
                  The preview runs as a page of its own. Its toggle and the Light/Dark switch above it move each other.
                  The switch is this site&apos;s: it shows every preview here in light or dark.
                </P>
                <H3 id="testing">Testing</H3>
                <P>
                  A test starts light, whatever the <C>theme</C> setting or the machine says, so it passes the same
                  everywhere. <C>render(App(), theme=&quot;dark&quot;)</C> starts it dark, as{" "}
                  <C>set_theme(&quot;dark&quot;)</C> would:
                </P>
                <CodeBlock
                  lang="python"
                  title="test_app.py"
                  code={`from spidder.testing import render, click
from app import App


def test_switches_to_dark():
    screen = render(App())
    click(screen.find(role="button", name="Dark"))
    assert screen.has(role="button", name="Light")


def test_starts_dark():
    screen = render(App(), theme="dark")
    assert screen.has(role="button", name="Light")`}
                />
                <H3 id="limits">What it doesn&apos;t change</H3>
                <List>
                  <li>
                    Images, logos and what a <C>@js</C> widget draws stay as they are. Give a logo a dark version of its
                    own if it needs one.
                  </li>
                  <li>
                    On a pre-rendered page, text that reads <C>theme()</C> shows what the build saw until the app runs:
                    the <C>theme</C> setting, or light for <C>&quot;auto&quot;</C>. The colours are the visitor&apos;s
                    from the start.
                  </li>
                </List>
      </>
    ),
  },
  tutorials: {
    title: "Tutorial: your first component",
    body: ({ tutorialPy, tutorialJs }) => (
      <>
                <P>
                  Build a counter with an increment and a reset button, compile it, and read exactly what spidder
                  generates. About five minutes. For the full course, with every concept explained in depth, start{" "}
                  <A href="/docs/learn">the tutorial</A>.
                </P>

                <Step n={1} title="Write the component">
                  <P>
                    Create <C>counter.py</C>. A component is a function decorated with <C>@component</C> that returns one
                    element.
                  </P>
                  <CodeBlock lang="python" title="counter.py" code={tutorialPy} />
                  <List>
                    <li>
                      <C>state(0)</C> declares a reactive value and returns it with its setter.
                    </li>
                    <li>
                      Positional arguments are children, and keywords such as <C>className=</C> come after them, as
                      Python puts them. <C>children=[...]</C> does the same.
                    </li>
                    <li>
                      <C>on_click</C> takes a <C>lambda</C> that calls a setter.
                    </li>
                  </List>
                </Step>

                <Step n={2} title="Run it">
                  <CodeBlock
                    lang="bash"
                    title="Terminal"
                    code={`spidder dev counter.py
# serving counter.py at http://127.0.0.1:8000/`}
                  />
                  <P>
                    The dev server compiles the file, makes a page for it and mounts <C>Counter</C>. Leave it running:
                    every save recompiles and reloads.
                  </P>
                </Step>

                <Step n={3} title="Compile it, to read the output">
                  <CodeBlock
                    lang="bash"
                    title="Terminal"
                    code={`spidder counter.py --out-dir out
# compiled counter.py -> out/counter.js`}
                  />
                  <P>
                    This writes the readable development build: <C>out/counter.js</C> and <C>out/runtime.js</C>.{" "}
                    <C>spidder build counter.py</C> would write the small, minified one you ship.
                  </P>
                </Step>

                <Step n={4} title="Try it">
                  <P>
                    Here is that exact file, compiled by spidder and running on this page. The count in the
                    frame&apos;s header goes up by one per click: one text node written, nothing else.
                  </P>
                  <LiveExample src="/live/docs_counter.js" exportName="Counter" title="counter.py, compiled and running" />
                </Step>

                <Step n={5} title="Read what it generated">
                  <P>
                    The full output, unedited. The marked line is the only one that runs again when you click: one effect,
                    writing one text node. The button labels get plain text nodes and no effect, because they never
                    change. The function builds its element and returns it; <C>mount</C> is what puts it on the page.
                  </P>
                  <CodeBlock lang="javascript" title="out/counter.js" code={tutorialJs} mark={[lineOf(tutorialJs, "__rt.effect(")]} />
                </Step>
      </>
    ),
  },
  components: {
    title: "Components",
    body: () => (
      <>
                <P>
                  A component is a Python function decorated with <C>@component</C>. Its parameters are its{" "}
                  <A href="/docs/props">props</A>. Its body holds <C>state(...)</C> declarations followed by one{" "}
                  <C>return</C>.
                </P>
                <CodeBlock
                  lang="python"
                  code={`from spidder import component, state, div, p


@component
def Greeting():
    name, set_name = state("world")
    return div(p(f"Hello, {name}!"))`}
                />
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["The body runs once", <>Anything that changes belongs in the view, as an expression.</>],
                    [<>State, computed values, then <C key="r">return</C></>, <>An assignment like <C key="t">total = n + 1</C> is a <A key="a" href="/docs/computed">computed value</A>. Other statements, like an <C key="i">if</C>, are rejected with an explanation.</>],
                    ["Any number per file", <>A component can use one defined further down, as Python allows.</>],
                    ["The page starts with the last one", <>In the app&apos;s file, put <C key="l">App</C> at the end, below the components it uses. <C key="m">--component</C> names another to start with.</>],
                    ["Export name = function name", <><C key="d">def Counter()</C> becomes <C key="e">export function Counter()</C>, which builds and returns its element.</>],
                    ["Use one inside another by calling it", <><C key="f">Badge(&quot;New&quot;)</C> works anywhere an element does. See <A key="g" href="/docs/props">Props</A>.</>],
                  ]}
                />
                <Callout kind="note" title="Components in other files">
                  Import them with ordinary Python: <C>from ui import Badge</C>. See <A href="/docs/imports">Multiple files</A>.
                </Callout>
      </>
    ),
  },
  state: {
    title: "State",
    body: () => (
      <>
                <P>
                  <C>state(initial)</C> declares a reactive value. Unpack it into exactly two names: the value and its
                  setter.
                </P>
                <CodeBlock
                  lang="python"
                  code={`count, set_count = state(0)          # number
is_open, set_open = state(False)     # bool
name, set_name = state("Ada")        # string
todos, set_todos = state([])         # list
user, set_user = state({"id": 1})    # dict`}
                />
                <List>
                  <li>
                    <Strong>Reading</Strong> a value in the view subscribes that one node to it. There are no dependency
                    arrays.
                  </li>
                  <li>
                    <Strong>Writing</Strong> happens only through the setter, called from an event handler:{" "}
                    <C>set_count(count + 1)</C>.
                  </li>
                  <li>
                    <Strong>The initial value decides the kind</Strong> (scalar, list or dict). The compiler uses it to
                    apply Python&apos;s rules where JavaScript&apos;s differ. See{" "}
                    <A href="/docs/python-semantics">Python semantics</A>.
                  </li>
                </List>
                <H3>Treat state as immutable</H3>
                <P>
                  To change a list or dict, build a new one and pass it to the setter. Changing it in place, as in{" "}
                  <C>todos.append(x)</C>, would never notify the UI, so the compiler rejects it.
                </P>
                <CodeBlock
                  lang="python"
                  code={`set_todos(todos + [new_todo])                                         # add
set_todos([t for t in todos if t["id"] != todo["id"]])                # remove
set_todos([{**t, "done": True} if t["id"] == todo["id"] else t
           for t in todos])                                           # update one
set_todos(list(reversed(todos)))                                      # reorder`}
                />
                <H3 id="kept">Kept when you save</H3>
                <P>
                  When you save, <C>spidder dev</C> reloads the page, and each <C>state()</C> comes back with the value it
                  had: what you typed, the count you clicked to, the shared cart. The page is still built afresh from
                  your new code; only the values are carried over. From 0.16.0.
                </P>
                <List>
                  <li>
                    Each value goes back to the same <C>state()</C> in the same component, by name: the second{" "}
                    <C>Row</C>&apos;s <C>on</C> to the second <C>Row</C>. Rows the page builds later, after data
                    arrives, start afresh.
                  </li>
                  <li>
                    Change a <C>state()</C>&apos;s starting value, <C>state(0)</C> to <C>state(10)</C>, and the new value
                    is used.
                  </li>
                  <li>
                    Numbers, text, booleans, <C>None</C>, and lists and dicts of them are kept. Records, sets and tuples
                    start afresh.
                  </li>
                  <li>A save that doesn&apos;t compile keeps them until the save that fixes it.</li>
                  <li>
                    Reloading the page yourself starts afresh, as does <C>spidder build</C>: none of this is in a release
                    bundle. For a value your visitors find again, use{" "}
                    <A href="/docs/saved-state">saved_state()</A>.
                  </li>
                </List>
      </>
    ),
  },
  computed: {
    title: "Computed values",
    body: () => (
      <>
                <P>
                  A plain assignment in a component body is a <Strong>computed value</Strong>: a live value worked out from
                  the values above it, kept up to date with no dependency list.
                </P>
                <CodeBlock
                  lang="python"
                  code={`TAX = 0.2


@component
def Cart():
    items, set_items = state([{"id": 1, "name": "Tea", "price": 4.5, "qty": 2}])
    count = sum([i["qty"] for i in items])
    total = sum([i["price"] * i["qty"] for i in items])
    tax = total * TAX
    return div(
        ul([li(f"{i['qty']} × {i['name']}", key=i["id"]) for i in items]),
        p(f"{count} items: {total:.2f} + {tax:.2f} tax = {total + tax:.2f}"),
    )`}
                />
                <P>Each assignment compiles to one line, a signal whose value comes from a function:</P>
                <CodeBlock
                  lang="javascript"
                  code={`const total = __rt.computed(() => __rt.pySum(items.get().map((i) => __rt.pyMul(i["price"], i["qty"]))));
const tax = __rt.computed(() => __rt.pyMul(total.get(), TAX));`}
                />
                <Table
                  head={["Promise", "Detail"]}
                  rows={[
                    ["Worked out once per change", <>When <C key="a">items</C> changes, <C key="b">total</C> runs once, however many places show it.</>],
                    ["Before anything that shows it", <>A text showing <C key="a">count</C> and <C key="b">total</C> is written once per change, with both new values.</>],
                    ["An equal result writes nothing", "Including lists and dicts: a computed list that comes out equal doesn't touch the page."],
                    ["Unrelated changes cost nothing", "A value that isn't read isn't recalculated."],
                    ["It stops with its component", "After unmounting, a change to its inputs recalculates nothing."],
                  ]}
                />
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["It can read", "State, props, fetched data, computed values above it, constants and helpers. Only names defined above it."],
                    ["It can be used", "Anywhere a value can: text, classes, attributes, conditions, a list's source, props, and handlers."],
                    ["Names", <><C key="a">total = ...</C>, <C key="b">total: float = ...</C>, <C key="c">first, *rest = names</C>. A name can be set again, <C key="d">total = total * 2</C>, and the view reads the last value. A prop&apos;s or state&apos;s name can&apos;t be.</>],
                    ["Not an element", <><C key="a">header = h1(title)</C> is rejected. A part of a view goes in the view, or becomes a component.</>],
                    ["Eager", "It is recalculated when its inputs change, even inside a hidden branch. For something expensive, call a helper where it is shown."],
                  ]}
                />
                <H3 id="blocks">Working a value out step by step</H3>
                <P>
                  From 0.19.0, a component body can work a value out the way a helper does: <C>+=</C>, a name set again,{" "}
                  <C>if</C>, <C>for</C>, <C>while</C>, <C>try</C>, <C>match</C>, unpacking, and changes to a list or dict it
                  made itself.
                </P>
                <CodeBlock
                  lang="python"
                  code={`shown = todos
if hide_done:
    shown = [t for t in todos if not t["done"]]
left = 0
for t in todos:
    if not t["done"]:
        left += 1


def add():
    set_todos(todos + [{"text": text.strip(), "done": False}])
    set_text("")


return div(button("Add", on_click=add), p(f"{left} left"), ul([li(t["text"]) for t in shown]))`}
                />
                <List>
                  <li>
                    Each block is one computed value for the names it sets, worked out again when what it reads changes. A
                    name set again is a new value under the same name, and the view reads the last one.
                  </li>
                  <li>
                    A <C>def</C> in the body, or <C>name = lambda ...</C>, is a function of the component. One that calls a
                    setter, a callback prop, a request or <C>navigate</C> changes state: it is a handler, passed by name,
                    as <C>on_click=add</C>. The others are values, and can be called in the view.
                  </li>
                  <li>
                    State is still changed only in handlers: <C>count += 1</C> in the body is an error that says to call{" "}
                    <C>set_count</C>. A name the view reads must be set on every path through a block, and the view is
                    returned once, at the end.
                  </li>
                </List>
                <P>
                  <C>spidder explain</C> labels them <Strong>computed</Strong>, with a wire from each value they read. The
                  tutorial&apos;s <A href="/docs/learn/computed">Computed values</A> chapter builds a cart, and shows the write
                  counts live.
                </P>
      </>
    ),
  },
  elements: {
    title: "Elements and attributes",
    body: () => (
      <>
                <P>
                  Import an element by its HTML tag name. Positional arguments are children. Keyword arguments are{" "}
                  <C>className</C>, attributes, <C>on_*</C> handlers, <C>key</C>, or <C>children</C>.
                </P>
                <CodeBlock
                  lang="python"
                  code={`div(
    h2("Sign up", className="text-xl font-semibold"),
    label("Name", for_="name"),                        # for_ becomes for
    input(id="name", type="text", placeholder="Your name"),
    a("Read the docs", href="/docs", className="underline"),
    button("Close", aria_label="Close dialog"),        # aria_label becomes aria-label
    className="flex flex-col gap-3",
)`}
                />
                <H3>Children</H3>
                <P>
                  A child can be a string, an f-string or other text expression, an element, a conditional, or a list
                  comprehension. These three lines are the same:
                </P>
                <CodeBlock
                  lang="python"
                  code={`div(h1("Title"), p("Body"))
div([h1("Title"), p("Body")])           # a list passed by position is several children
div(children=[h1("Title"), p("Body")])`}
                />
                <H3 id="classes-first">Classes first</H3>
                <P>
                  For a big container, you can put its classes first: <C>{'div["..."](...)'}</C>. It&apos;s the same as{" "}
                  <C>className=</C>, so the container&apos;s layout reads before what it holds:
                </P>
                <CodeBlock
                  lang="python"
                  code={`return div["flex items-center gap-3 rounded-xl border p-4"](
    Avatar(person["name"], size="sm"),
    div(
        p(person["name"], className="text-sm font-medium"),
        p(person["role"], className="text-xs text-zinc-500"),
    ),
    Button("Message", variant="secondary", size="sm"),
)`}
                />
                <List>
                  <li>
                    <Strong>Use the brackets on a parent that holds several lines of children</Strong>, and{" "}
                    <C>className=</C> everywhere else.
                  </li>
                  <li>
                    <Strong>One or the other:</Strong> an element with both is a compile error that says which to keep.
                    The brackets take one string, or an expression giving one:{" "}
                    <C>{'div["px-2 " + ("bg-red-50" if error else "")](...)'}</C>.
                  </li>
                  <li>
                    <Strong>Elements only.</Strong> Components take <C>className=</C>:{" "}
                    <C>{'Card(..., className="p-4")'}</C>. Brackets on a component are an error that says so.
                  </li>
                </List>
                <H3>Elements</H3>
                <div className="my-4 flex flex-wrap gap-1.5">
                  {elements.map((e) => (
                    <C key={e}>{e}</C>
                  ))}
                </div>
                <H3>Attributes</H3>
                <div className="my-4 flex flex-wrap gap-1.5">
                  {attributes.map((a) => (
                    <C key={a}>{a}</C>
                  ))}
                </div>
                <P>
                  <C>for_</C> has a trailing underscore because <C>for</C> is a Python keyword. Any name starting with{" "}
                  <C>aria_</C> or <C>data_</C> is accepted too, with the underscore turned into a dash:{" "}
                  <C>aria_checked</C> becomes <C>aria-checked</C>. Any other attribute name is a compile error that names
                  it, with the closest one spidder knows: &quot;did you mean <C>draggable</C>?&quot;.
                </P>
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["SVG names", <>Underscores become dashes, <C key="a">stroke_width</C> is <C key="b">stroke-width</C>, except the names SVG writes in camel case: <C key="c">view_box</C>, <C key="d">gradient_units</C>, <C key="e">gradient_transform</C>, <C key="f">preserve_aspect_ratio</C> and <C key="g">path_length</C>. <C key="h">linear_gradient</C>, <C key="i">radial_gradient</C> and <C key="j">clip_path</C> are written <C key="k">&lt;linearGradient&gt;</C>, <C key="l">&lt;radialGradient&gt;</C> and <C key="m">&lt;clipPath&gt;</C>.</>],
                    ["True or false words", <><C key="a">draggable</C>, <C key="b">contenteditable</C> and <C key="c">spellcheck</C> are written as <C key="d">&quot;true&quot;</C> or <C key="e">&quot;false&quot;</C>, so <C key="f">draggable=False</C> stops an image being dragged.</>],
                    ["Elements with no children", <><C key="a">br</C>, <C key="b">wbr</C>, <C key="c">hr</C>, <C key="d">img</C>, <C key="e">input</C>, <C key="f">col</C>, <C key="g">source</C>, <C key="h">track</C> and <C key="i">area</C>: a child given to one is a compile error.</>],
                    ["Names Python keeps", <><C key="a">del_</C>, <C key="b">map_</C> and <C key="c">filter_</C> end with an underscore, as <C key="d">for_</C> does, because <C key="e">del</C> is a keyword and <C key="f">map</C> and <C key="g">filter</C> are builtins you still want. So does the attribute <C key="h">in_</C>. The underscore is dropped in the page.</>],
                    ["SVG effects", <><C key="a">text_path</C>, <C key="b">foreign_object</C> and the <C key="c">fe_</C> effects, such as <C key="d">fe_gaussian_blur</C>, are written as SVG writes them: <C key="e">&lt;textPath&gt;</C>, <C key="f">&lt;foreignObject&gt;</C>, <C key="g">&lt;feGaussianBlur&gt;</C>. Their attributes too: <C key="h">std_deviation</C> is <C key="i">stdDeviation</C>, <C key="j">marker_end</C> is <C key="k">marker-end</C>.</>],
                    ["Your names first", <>Some newer elements are ordinary words: <C key="a">time</C>, <C key="b">text</C>, <C key="c">title</C>, <C key="d">line</C>, <C key="e">progress</C>. Where your app has a helper, constant, import or callable prop by that name, the name is yours, not the element.</>],
                    [<C key="a">muted</C>, <>Set as a property too, so <C key="b">video(muted=is_muted)</C> follows state; the attribute alone only sets how a video starts. <C key="c">paused=</C>, <C key="d">current_time=</C>, <C key="e">volume=</C> and <C key="f">playback_rate=</C> drive a video or an audio from state: see <A key="g" href="/docs/media#playback">Images, video and audio</A>.</>],
                    ["Addresses", <><C key="a">src</C> on media and frames, <C key="b">poster</C>, <C key="c">cite</C>, <C key="h">href</C> on an <C key="i">area</C> or an SVG <C key="j">image</C> or <C key="k">use</C>, and each address in a <C key="d">srcset</C> are handled as <C key="e">href</C> is: never a <C key="f">javascript:</C> address, and put under the app&apos;s folder for <C key="g">--base</C>.</>],
                    ["Left out", <><C key="a">embed</C> and <C key="b">object</C>: they run plugins and pages the app doesn&apos;t control. See <A key="c" href="/docs/media#not-built-in">Images, video and audio</A>.</>],
                  ]}
                />
                <H3>Dialogs, focus and icons</H3>
                <P>
                  New in 0.4.0, and the reason <C>spidder.ui</C> could gain <C>Dialog</C> and <C>Menu</C>. Any
                  app can use them:
                </P>
                <CodeBlock
                  lang="python"
                  code={`dialog(h2("Saved"), modal=True, on_close=lambda: set_open(False)) if is_open else None
input(value=name, on_input=set_name, autofocus=True)
svg(path(d="M5 12h14"), view_box="0 0 24 24", stroke="currentColor", stroke_width="2")`}
                />
                <Table
                  head={["You write", "What happens"]}
                  rows={[
                    [<C key="a">dialog(modal=True)</C>, <>Shown with the browser&apos;s <C key="b">showModal()</C>: focus stays inside, the rest of the page is inert, and Escape closes it. Only a <C key="c">dialog</C> can be modal, and only with the literal <C key="d">True</C>.</>],
                    [<><C key="a">autofocus=True</C>, on any element</>, <>Focuses it when it appears, not only on page load, and gives focus back to where it was when it leaves. To move the focus at another moment, use <C key="b">focus()</C> (see <A key="c" href="/docs/accessibility">Accessibility</A>).</>],
                    [<><C key="a">on_keydown</C> on an element that isn&apos;t a form control</>, "The arrow keys, Home, End and Space no longer scroll the page while it has focus, so a custom widget can use them."],
                    [<><C key="a">svg</C>, <C key="b">path</C>, <C key="c">circle</C>, <C key="h">rect</C>, <C key="i">line</C>, <C key="j">text</C>, …</>, <>Made in the SVG namespace. <C key="d">view_box</C> becomes <C key="e">viewBox</C>, and <C key="f">stroke_width</C> becomes <C key="g">stroke-width</C>.</>],
                  ]}
                />
                <H3>Dynamic attributes</H3>
                <P>
                  <C>className</C> and every attribute take any expression. A constant is written once. An expression
                  that reads state gets one effect, which writes only when the value actually changes.
                </P>
                <CodeBlock
                  lang="python"
                  code={`span(t["text"], className="line-through" if t["done"] else "")
a("Profile", href=f"/users/{user['id']}")
button("Save", disabled=busy, aria_label=None if busy else "Save now")`}
                />
                <Table
                  head={["Value", "Result"]}
                  rows={[
                    [<><C key="n">None</C> or <C key="f">False</C></>, "The attribute is left off"],
                    [<C key="t">True</C>, <>The attribute is set, empty, as HTML boolean attributes like <C key="d">disabled</C> expect</>],
                    ["Anything else", "Written as Python would print it"],
                  ]}
                />
                <Callout kind="note" title="javascript: addresses are never written">
                  A <C>javascript:</C> address runs code when its link is followed, so spidder never writes one. In your
                  code, <C>a(href=&quot;javascript:...&quot;)</C> is a compile error: use <C>on_click=</C>. An address
                  worked out while the app runs, such as one a user typed, is left off the link if it is one, with an
                  error in the console, however it is spelled. From 0.9.1. See <A href="/docs/security">Security</A>.
                </Callout>
                <Callout kind="warning" title="Tailwind needs whole class names">
                  Tailwind finds classes by scanning your files for complete names, so a name built in pieces, like{" "}
                  <C>f&quot;bg-{"{tone}"}-100&quot;</C>, is never generated. Choose between whole names instead:{" "}
                  <C>&quot;bg-green-100&quot; if ok else &quot;bg-amber-100&quot;</C>. <C>spidder build</C> warns when
                  it finds one; see <A href="/docs/styling">Styling</A>.
                </Callout>
      </>
    ),
  },
  events: {
    title: "Events",
    body: () => (
      <>
                <P>
                  A keyword starting with <C>on_</C> binds the DOM event of that name: <C>on_click</C> listens for{" "}
                  <C>click</C>, <C>on_submit</C> for <C>submit</C>, and so on. The names are the browser&apos;s, in small
                  letters and with no more underscores: <C>on_mouseenter</C>, <C>on_dblclick</C>. From 0.23.2, one that is
                  close to a real event but isn&apos;t, such as <C>on_clik</C> or <C>on_mouse_enter</C>, stops the build
                  with the name you meant.
                </P>
                <CodeBlock
                  lang="python"
                  code={`button("+1", on_click=lambda: set_count(count + 1))
button("Reset", on_click=lambda: set_count(0))
button("Toggle", on_click=lambda: set_open(not is_open))`}
                />
                <P>
                  A handler is a <C>lambda</C> whose body is one expression: a call to a setter or a{" "}
                  <A href="/docs/callbacks">callback prop</A>, a tuple of calls, or a conditional. A callback prop can also be
                  passed straight through: <C>button(&quot;Delete&quot;, on_click=on_delete)</C>. Handlers on form
                  controls may take one parameter; see <A href="/docs/forms">Forms and input</A>.
                </P>
                <Table
                  head={["Handler", "Result"]}
                  rows={[
                    [<C key="1">lambda: set_count(count + 1)</C>, "OK"],
                    [<C key="1b">lambda: on_delete(task[&quot;id&quot;])</C>, "OK, calls a callback prop"],
                    [<C key="2">lambda: (set_a(1), set_b(2))</C>, "OK: both calls in order, applied together"],
                    [<C key="2b">lambda: add() if text else None</C>, <>OK: the call only when <C key="t">text</C> is truthy</>],
                    [<C key="2c">upload.cancel</C>, <>OK on an element: stops a request from <C key="p">post</C> (see <A key="u" href="/docs/uploads#cancel">Cancelling</A>)</>],
                    [<C key="3">lambda: todos.append(x)</C>, "Rejected: changes state in place (the error shows the fix)"],
                    [<C key="4">lambda e: set_count(1)</C>, <>Rejected on <C key="c">on_click</C>: a click gives no value</>],
                  ]}
                />
                <P>
                  These events give a value too: <C>on_timeupdate</C>, <C>on_loadedmetadata</C>, <C>on_volumechange</C>,{" "}
                  <C>on_error</C> and the rest on a <C>video</C> or an <C>audio</C>, and <C>on_load</C> on an{" "}
                  <C>img</C>. See <A href="/docs/media#events">Images, video and audio</A>.
                </P>
      </>
    ),
  },
  media: {
    title: "Images, video and audio",
    body: () => (
      <>
                <P>
                  Images, video and audio are elements like any other: <C>img</C>, <C>picture</C>, <C>video</C>,{" "}
                  <C>audio</C>, <C>source</C> and <C>track</C>. New in 0.20.0: a video or an audio plays, pauses, seeks
                  and changes volume and speed from <Strong>state</Strong>. Its events give values you can store: the
                  time, the length, the volume, or what went wrong. An image&apos;s <C>on_load</C> gives its size.
                </P>
                <LiveExample src="/live/docs_media.js" exportName="Player" title="docs_media.py, compiled and running" />
                <CodeBlock
                  lang="python"
                  code={`playing, set_playing = state(False)
at, set_at = state(0.0)

video(
    source(src="/media/clock.webm", type="video/webm"),
    source(src="/media/clock.mp4", type="video/mp4"),
    track(kind="captions", src="/media/clock.vtt", srclang="en", label="English", default=True),
    poster="/media/clock.jpg",
    paused=not playing,                        # state says whether it plays
    current_time=at,                           # and where it is
    on_play=lambda: set_playing(True),         # its events keep state in step
    on_pause=lambda: set_playing(False),
    on_timeupdate=set_at,                      # gives the time, in seconds
)
button("Pause" if playing else "Play", on_click=lambda: set_playing(not playing))`}
                />

                <H3 id="images">Images</H3>
                <CodeBlock
                  lang="python"
                  code={`img(src="/photos/bike.jpg", alt="A red bicycle against a wall", width=1200, height=800)
img(src="/divider.svg", alt="")                       # only decoration: a screen reader skips it
img(src=photo["url"], alt=photo["caption"], loading="lazy", decoding="async")
img(src="/photos/bike-small.jpg", srcset="/photos/bike-small.jpg 400w, /photos/bike.jpg 1200w",
    sizes="(min-width: 768px) 50vw, 100vw", alt="A red bicycle")
picture(
    source(srcset="/photos/bike.avif", type="image/avif"),
    img(src="/photos/bike.jpg", alt="A red bicycle"),
)`}
                />
                <List>
                  <li>
                    <Strong>Give every image <C>alt=</C>.</Strong> Say what it shows. Write <C>alt=&quot;&quot;</C>{" "}
                    for an image that is only decoration, so a screen reader skips it. An <C>img</C> with no{" "}
                    <C>alt</C> at all is a warning from <C>spidder build</C>, <C>spidder dev</C> and{" "}
                    <C>spidder check</C>.
                  </li>
                  <li>
                    <C>width=</C> and <C>height=</C> keep the page from jumping as the image loads: the browser saves the
                    space. A class can still size it.
                  </li>
                  <li>
                    <C>loading=&quot;lazy&quot;</C> waits until the image is near the screen.{" "}
                    <C>fetchpriority=&quot;high&quot;</C> hurries the one that matters most.
                  </li>
                  <li>
                    <C>src</C>, <C>srcset</C> and <C>poster</C> are addresses like <C>href</C>: never a{" "}
                    <C>javascript:</C> one, and put under your app&apos;s folder by <C>--base</C>.
                  </li>
                </List>
                <P>
                  <C>on_load</C> gives the image&apos;s own size, before any styling, as{" "}
                  <C>{"{"}&quot;width&quot;: 1200, &quot;height&quot;: 800{"}"}</C>. <C>on_error</C> runs when it
                  can&apos;t load, so you can show something else:
                </P>
                <CodeBlock
                  lang="python"
                  code={`size, set_size = state(None)
broken, set_broken = state(False)

p("The photo couldn't load") if broken else img(
    src=photo["url"],
    alt=photo["caption"],
    on_load=set_size,                          # {"width": ..., "height": ...}
    on_error=lambda: set_broken(True),
)
p(f"{size['width']} × {size['height']}") if size else None`}
                />

                <H3 id="video-and-audio">Video and audio</H3>
                <P>
                  Give one <C>src=</C>, or several <C>source</C> children in the order to try: the browser plays the
                  first it can. <C>track</C> adds captions or subtitles from a WebVTT file. The attributes are
                  HTML&apos;s:
                </P>
                <Table
                  head={["Attribute", "Does"]}
                  rows={[
                    [<C key="a">controls=True</C>, "The browser's own play button, time bar and volume"],
                    [<C key="a">poster=</C>, "An image shown before a video plays"],
                    [<C key="a">preload=</C>, <><C key="b">&quot;none&quot;</C>, <C key="c">&quot;metadata&quot;</C> (enough to know the length) or <C key="d">&quot;auto&quot;</C></>],
                    [<C key="a">loop=True</C>, "Starts again at the end"],
                    [<C key="a">playsinline=True</C>, "Plays in the page on a phone, not full screen"],
                    [<C key="a">muted=</C>, <>Follows state: <C key="b">muted=is_muted</C> mutes and unmutes it</>],
                    [<C key="a">autoplay=True</C>, <>Starts on its own, but only if it is muted. See <A key="b" href="#autoplay">Autoplay</A></>],
                  ]}
                />

                <H3 id="playback">Playback from state</H3>
                <P>
                  Four props say what a video or an audio is doing. Each is set again whenever the state it reads
                  changes, so a button only changes state:
                </P>
                <Table
                  head={["Prop", "Does"]}
                  rows={[
                    [<C key="a">paused=</C>, <>Plays or pauses it: <C key="b">paused=not playing</C></>],
                    [<C key="a">current_time=</C>, "Seeks, in seconds"],
                    [<C key="a">volume=</C>, "From 0 to 1. A value outside is kept within"],
                    [<C key="a">playback_rate=</C>, <>Speed: <C key="b">1</C> as recorded, <C key="c">2</C> twice as fast. A new source keeps it</>],
                  ]}
                />
                <P>
                  The video can also change by itself: it ends, someone uses its <C>controls</C>, or the phone pauses it
                  for a call. Its events tell you, so keep state in step with them. <C>on_play</C> and{" "}
                  <C>on_pause</C> set <C>playing</C>, and <C>on_timeupdate</C> sets <C>at</C>, as in the example
                  above.
                </P>
                <List>
                  <li>
                    <Strong>Seeking doesn&apos;t stutter.</Strong> <C>current_time=at</C> with{" "}
                    <C>on_timeupdate=set_at</C> is a loop: the video says where it is, and state sends it there.
                    spidder seeks only when the time is more than a quarter of a second from where the video is, so
                    the loop does nothing until you move <C>at</C> yourself, from a slider or a Skip button.
                  </li>
                  <li>
                    These props are only for <C>video</C> and <C>audio</C>. <C>paused=</C> on a <C>div</C> is a compile
                    error, and so is <C>autoplay=</C> with <C>paused=</C>: both say whether it plays. Keep{" "}
                    <C>paused=</C>.
                  </li>
                </List>

                <H3 id="events">Events that give values</H3>
                <P>
                  On a <C>video</C> or an <C>audio</C>, these handlers may take one parameter, as a text field&apos;s{" "}
                  <C>on_input</C> does. The others, such as <C>on_play</C>, <C>on_pause</C>, <C>on_ended</C>,{" "}
                  <C>on_playing</C> and <C>on_waiting</C>, give nothing.
                </P>
                <Table
                  head={["Handler", "Gives"]}
                  rows={[
                    [<><C key="a">on_timeupdate</C>, <C key="b">on_seeking</C>, <C key="c">on_seeked</C></>, "Where it is, in seconds, a float"],
                    [<><C key="a">on_loadedmetadata</C>, <C key="b">on_durationchange</C></>, <>How long it is, in seconds. <C key="c">None</C> while unknown, <C key="d">inf</C> for a live stream</>],
                    [<C key="a">on_volumechange</C>, "Its volume, from 0 to 1"],
                    [<C key="a">on_ratechange</C>, "Its speed"],
                    [<C key="a">on_progress</C>, "How far it has loaded from where it is, in seconds: what it can play without waiting"],
                    [<C key="a">on_error</C>, "What went wrong, in a sentence you can show"],
                    [<><C key="a">on_load</C>, on an <C key="b">img</C></>, <><C key="c">{"{"}&quot;width&quot;: ..., &quot;height&quot;: ...{"}"}</C>, its own size</>],
                  ]}
                />
                <P>
                  <C>on_error</C> runs once the video can&apos;t play: when its <C>src</C> fails, or when the last of its{" "}
                  <C>source</C>s does. The sentence says why, such as &quot;The video can&apos;t be played: its file
                  wasn&apos;t found, or its format isn&apos;t supported.&quot;, or that the network failed, or that the
                  file is damaged.
                </P>

                <H3 id="autoplay">Autoplay</H3>
                <P>
                  Browsers don&apos;t start a video or an audio with sound before someone has clicked on the page. So{" "}
                  <C>autoplay=True</C> works on a muted video, such as a background loop, and otherwise the video sits
                  still. <C>spidder build</C> warns about <C>autoplay=True</C> without <C>muted=True</C>.
                </P>
                <CodeBlock
                  lang="python"
                  code={`video(src="/media/waves.mp4", autoplay=True, muted=True, loop=True, playsinline=True, aria_hidden="true")`}
                />
                <P>
                  The same applies to <C>paused=False</C> set before anyone has clicked. When the browser refuses,
                  spidder sends the video an <C>error</C> and a <C>pause</C>. <C>on_error</C> gets &quot;The browser
                  wouldn&apos;t start the video before someone clicked on the page: start it from a button, or mute
                  it.&quot;, and state that follows <C>on_pause</C> turns back, so the button says Play again.
                  Started from a click, it plays.
                </P>

                <H3 id="testing">Testing</H3>
                <P>
                  In a test, no file plays and nothing loads by itself, so a test gives the same result each time.{" "}
                  <C>fire()</C> says what happened. A found video reads <C>paused</C>, <C>current_time</C>,{" "}
                  <C>duration</C>, <C>volume</C>, <C>muted</C> and <C>playback_rate</C>:
                </P>
                <CodeBlock
                  lang="python"
                  title="tests/test_player.py"
                  code={`from spidder.testing import click, fire, render

from components.player import Player


def test_plays_to_the_end():
    screen = render(Player())
    talk = screen.find(css="video")
    fire(talk, "loadedmetadata", duration=20)
    click(screen.find(role="button", name="Play"))
    assert not talk.paused
    fire(talk, "timeupdate", current_time=12.5)
    assert screen.has(text="0:12 / 0:20")
    fire(talk, "ended")                        # it pauses at the end, as a browser's does
    assert screen.find(role="button", name="Play")


def test_shows_the_photo_size():
    screen = render(Photo())
    fire(screen.find(role="img", name="A red bicycle"), "load", width=1200, height=800)
    assert screen.has(text="1200 × 800")`}
                />
                <P>
                  See <A href="/docs/testing#media">Testing</A> for what <C>fire()</C> takes.
                </P>

                <H3 id="not-built-in">Not built in</H3>
                <List>
                  <li>
                    <C>embed</C> and <C>object</C> are left out on purpose: they run plugins and pages you don&apos;t
                    control. Use <C>video</C>, <C>audio</C>, <C>img</C>, or an <C>iframe</C> with <C>sandbox=</C>.
                  </li>
                  <li>
                    The camera and microphone, recording, Web Audio, streaming formats such as HLS, full screen and
                    picture-in-picture are reached through <A href="/docs/javascript">Calling JavaScript</A>. Give the
                    element <C>use=</C> to hand it to your JavaScript.
                  </li>
                </List>
      </>
    ),
  },
  forms: {
    title: "Forms and input",
    body: () => (
      <>
                <P>
                  A handler on a form control may take <Strong>one parameter</Strong>. It receives the event&apos;s value,
                  never a browser event object:
                </P>
                <CodeBlock
                  lang="python"
                  code={`input(value=name, on_input=lambda text: set_name(text))
input(type="checkbox", checked=done, on_change=lambda ticked: set_done(ticked))
select(option("Small", value="S"), option("Large", value="L"), value=size, on_change=lambda s: set_size(s))
input(on_keydown=lambda key: submit() if key == "Enter" else None)`}
                />
                <Table
                  head={["Event", "The parameter is"]}
                  rows={[
                    [<><C key="a">on_input</C>, <C key="b">on_change</C> on a text input or textarea</>, <>the text, a <C key="c">str</C></>],
                    [<>the same on a <C key="a">select</C></>, <>the picked option&apos;s <C key="b">value</C>, a <C key="c">str</C></>],
                    ["the same on a checkbox or radio", <>whether it is ticked, a <C key="a">bool</C></>],
                    [<>the same on a <C key="a">type=&quot;number&quot;</C> or range input</>, <>a number, or <C key="b">None</C> when empty</>],
                    [<><C key="a">on_keydown</C>, <C key="b">on_keyup</C></>, <>the key&apos;s name, such as <C key="c">&quot;Enter&quot;</C></>],
                    [<><C key="a">on_change</C> on a <C key="b">type=&quot;file&quot;</C> input</>, <>the files picked, a list of dicts with <C key="c">name</C>, <C key="d">size</C> and <C key="e">type</C></>],
                    [<><C key="a">on_drop</C> on any element</>, <>the files dropped on it, the same list (see <A key="b" href="/docs/uploads">Files and uploads</A>)</>],
                    [<><C key="a">on_scroll</C> on an element that scrolls</>, <>how far down it is scrolled, in pixels (its <C key="b">scrollTop</C>), a number. From 0.20.2</>],
                  ]}
                />
                <List>
                  <li>
                    <Strong>A setter can be the handler.</Strong> <C>on_input=set_name</C> is short for{" "}
                    <C>on_input=lambda text: set_name(text)</C>. It works wherever a value is given, including callback
                    props and <C>then=</C>; on <C>on_click</C>, which gives none, write the lambda. From 0.19.1, <C>then=</C> and{" "}
                    <C>optimistic=</C> also take a <C>def</C> of the component&apos;s by name, as an event does.
                  </li>
                  <li>
                    <Strong>Only these events give a value.</Strong> A parameter on <C>on_click</C> or any other event is a
                    compile error, and so is <C>on_input</C> or <C>on_change</C> on an element that isn&apos;t an{" "}
                    <C>input</C>, <C>textarea</C> or <C>select</C>.
                  </li>
                  <li>
                    <Strong>At most one parameter.</Strong> Its name is yours to choose.
                  </li>
                  <li>
                    <Strong>Fields follow state.</Strong> <C>value</C> and <C>checked</C> are written as live properties,
                    so <C>set_text(&quot;&quot;)</C> empties a field even after someone typed in it.
                  </li>
                  <li>
                    <Strong>Submitting never reloads.</Strong> <C>form(on_submit=...)</C> runs the handler and stops the
                    browser&apos;s default reload. Enter in a field submits its form, and a <C>button</C> with{" "}
                    <C>type=&quot;submit&quot;</C> does too.
                  </li>
                </List>
                <CodeBlock
                  lang="python"
                  title="A form that adds a task and clears itself"
                  code={`form(
    input(value=text, on_input=lambda t: set_text(t)),
    button("Add", type="submit"),
    on_submit=lambda: (set_todos(todos + [text]), set_text("")) if text else None,
)`}
                />
                <P>
                  Not covered yet: mouse position, dragging elements to reorder them, and stopping an event from bubbling.
                  Files, picked or dropped, are in <A href="/docs/uploads">Files and uploads</A>. The tutorial&apos;s <A href="/docs/learn/forms">Forms and input</A> chapter builds forms step
                  by step.
                </P>
      </>
    ),
  },
  accessibility: {
    title: "Accessibility",
    body: () => (
      <>
                <P>
                  spidder writes the elements you name, so what a screen reader announces is what you wrote: use a{" "}
                  <C>button</C> for a button, a <C>label</C> or an <C>aria_label</C> for each field, and headings in
                  order. Any <C>aria_</C> attribute is accepted, and so are <C>role</C> and <C>tabindex</C>. The{" "}
                  <A href="/docs/library">spidder.ui</A> components do this for you.
                </P>
                <P>
                  Two things need more than an attribute, and spidder 0.18.0 adds a builtin for each: an id that is
                  unique on the page, to tie two elements together, and moving the keyboard focus when something
                  happens.
                </P>
                <H3>An id for each copy: unique_id()</H3>
                <P>
                  HTML ties elements together by id: a field to the error that describes it, a tab to its panel. An id
                  must be unique on the page, so a fixed one breaks as soon as the component is used twice.{" "}
                  <C>unique_id()</C>, on a line of a component&apos;s body, gives each copy its own:
                </P>
                <CodeBlock
                  lang="python"
                  code={`from typing import Callable
from spidder import component, unique_id, div, input, span


@component
def Field(label: str, value: str, on_input: Callable[[str], None], error: str = ""):
    field = unique_id("field")          # "field-sp1", then "field-sp2"
    error_id = f"{field}-error"
    return div(
        input(value=value, on_input=on_input, aria_label=label,
              aria_invalid="true" if error else None,
              aria_describedby=error_id if error else None),
        span(error, id=error_id) if error else None,
    )`}
                />
                <P>
                  Two copies of <C>Field</C> on a page point at two different errors, and a screen reader reads the
                  field&apos;s error when the field gets focus.
                </P>
                <Table
                  head={["", "How it works"]}
                  rows={[
                    [<C key="a">unique_id()</C>, <>An id such as <C key="b">sp3</C>. <C key="c">unique_id(&quot;field&quot;)</C> puts a word in front: <C key="d">field-sp3</C>. The word must be a string literal.</>],
                    ["When", "Made once, when the copy of the component is made. It stays the same through every update; a copy shown again after it was removed is a new copy, with a new id."],
                    ["Where", <>On a line of its own in a component&apos;s body, assigned to one name. In a view, a handler or a helper it is a compile error that says where it goes.</>],
                    ["More ids", <>Build them from it: <C key="a">f&quot;{"{"}field{"}"}-error&quot;</C> is a computed value like any other.</>],
                  ]}
                />
                <H3>Moving the keyboard focus: focus(id)</H3>
                <P>
                  <C>focus(id)</C> in a handler moves the keyboard focus to the element with that id. It waits until the
                  page shows what the handler changed, so it can focus an element the same handler made appear, and it
                  works written before or after a setter. Arrow keys between tabs, where only the selected tab is in
                  the Tab order:
                </P>
                <CodeBlock
                  lang="python"
                  code={`from spidder import component, state, unique_id, focus, div, button

TABS = ["Profile", "Billing", "Team"]


@component
def Settings():
    tabs = unique_id("tabs")
    selected, set_selected = state(0)
    return div(
        div(
            [
                button(
                    name,
                    key=name,
                    id=f"{tabs}-{i}",
                    role="tab",
                    aria_selected="true" if i == selected else "false",
                    aria_controls=f"{tabs}-panel",
                    tabindex="0" if i == selected else "-1",
                    on_click=lambda: set_selected(i),
                    on_keydown=lambda key: (
                        set_selected((i + 1) % 3),
                        focus(f"{tabs}-{(i + 1) % 3}"),
                    ) if key == "ArrowRight" else (
                        set_selected((i + 2) % 3),
                        focus(f"{tabs}-{(i + 2) % 3}"),
                    ) if key == "ArrowLeft" else None,
                )
                for i, name in enumerate(TABS)
            ],
            role="tablist",
            aria_label="Settings",
        ),
        div(f"{TABS[selected]} settings", id=f"{tabs}-panel", role="tabpanel",
            aria_labelledby=f"{tabs}-{selected}"),
    )`}
                />
                <P>
                  Focus also has to go somewhere when the element that had it goes away. Without a <C>focus</C>, deleting
                  a row from the keyboard leaves the focus on the page itself: a screen reader loses its place, and where
                  the next Tab goes depends on the browser.
                </P>
                <CodeBlock
                  lang="python"
                  code={`button("Delete", aria_label=f"Delete {t}",
       on_click=lambda: (set_todos([x for x in todos if x != t]), focus(new_todo)))`}
                />
                <Table
                  head={["", "How it works"]}
                  rows={[
                    ["Where", <>In a handler, alone or in a tuple with setters and callbacks, and in <C key="a">on_mount</C>: <C key="b">on_mount(lambda: focus(box))</C>. In a view it is a compile error: focus moves when something happens.</>],
                    ["The id", <>Any expression: an id from <C key="a">unique_id()</C>, or a string such as <C key="b">&quot;search&quot;</C>.</>],
                    ["No such element", "Nothing happens, and nothing is raised."],
                    [<C key="a">autofocus=True</C>, <>Still the simpler way to focus an element when it appears (see <A key="b" href="/docs/elements">Elements and attributes</A>). <C key="c">focus</C> is for the other moments.</>],
                  ]}
                />
                <Callout kind="note" title="Your own unique_id or focus">
                  <p>
                    An app that already has something named <C>unique_id</C> or <C>focus</C>, such as a helper, an
                    import, a prop or a <A href="/docs/javascript">@js function</A>, keeps its own. These builtins apply
                    only where the name is free.
                  </p>
                </Callout>
                <H3>What they cost</H3>
                <P>
                  A release build ships each only to an app that uses it: <C>unique_id</C> adds 47 bytes gzipped,{" "}
                  <C>focus</C> 70. An app that uses neither builds to the same bytes as with 0.17.0.
                </P>
                <P>
                  Tests can find elements the way a screen reader does, by role and accessible name:{" "}
                  <C>screen.find(role=&quot;tab&quot;, name=&quot;Billing&quot;)</C>. See{" "}
                  <A href="/docs/testing">Testing</A>.
                </P>
                <P>
                  The tutorial&apos;s <A href="/docs/learn/accessibility">Ids and keyboard focus</A> chapter builds
                  keyboard tabs and fields step by step, running live.
                </P>
      </>
    ),
  },
  conditionals: {
    title: "Conditional rendering",
    body: () => (
      <>
                <P>Use Python&apos;s conditional expression. There is no separate API.</P>
                <CodeBlock
                  lang="python"
                  code={`div(
    p("Details") if is_open else p("Hidden"),          # swap subtrees
    span("Too many clicks") if count >= 3 else None,   # None renders nothing
    button("Hide" if is_open else "Show"),             # text only: one node, rewritten
)`}
                />
                <List>
                  <li>
                    <Strong>Only truthiness is tracked.</Strong> When <C>count</C> goes from 3 to 4,{" "}
                    <C>count &gt;= 3</C> stays true and the branch is left alone.
                  </li>
                  <li>
                    <Strong>A hidden branch is never built.</Strong> It costs nothing until it is shown.
                  </li>
                  <li>
                    <Strong>A removed branch is disposed.</Strong> Its effects stop, so it never updates off screen.
                  </li>
                  <li>When both sides are text, no elements are swapped: the one text node is rewritten.</li>
                  <li>Conditionals nest, and a branch can hold lists and other conditionals.</li>
                </List>
                <Callout kind="tip" title="Why not an if statement?">
                  The body runs once, so an <C>if</C> before <C>return</C> would be decided once and never again. The
                  compiler rejects it and suggests the expression form.
                </Callout>
      </>
    ),
  },
  lists: {
    title: "Lists and keys",
    body: () => (
      <>
                <P>A list comprehension in child position renders one row per item.</P>
                <CodeBlock
                  lang="python"
                  code={`ul([li(todo["text"], key=todo["id"]) for todo in todos])

# Filtered
ul([li(t["text"], key=t["id"]) for t in todos if not t["done"]])`}
                />
                <H3>Keys</H3>
                <P>
                  <C>key=</C> on the row element gives each row a stable identity, so spidder can tell a moved row from a
                  new one. Without <C>key</C>, rows are keyed by the item itself, which suits lists of plain strings or
                  numbers.
                </P>
                <List>
                  <li>Use a stable, unique value such as an id, never the position in the list.</li>
                  <li>
                    <C>key</C> is allowed only on the row element of a list comprehension.
                  </li>
                  <li>Duplicate explicit keys still render, and the runtime warns once in the console.</li>
                </List>
                <H3>What happens when the list changes</H3>
                <List ordered>
                  <li>Rows whose keys still exist are kept and given their new item.</li>
                  <li>Rows whose keys are gone are disposed.</li>
                  <li>Rows are built only for new keys.</li>
                  <li>
                    Rows already in order stay put, and only the rest move (a longest-increasing-subsequence pass, as in
                    Vue 3 and Inferno).
                  </li>
                </List>
                <P>Measured on 1,000 rows:</P>
                <Table
                  head={["Change", "Nodes moved", "Elements created"]}
                  rows={[
                    ["Swap two rows", "2", "0"],
                    ["Append one row", "1 inserted", "1"],
                    ["Edit one row's text", "0", "0"],
                    ["Move last row to front", "1", "0"],
                    ["Reverse all", "999 (the minimum)", "0"],
                  ]}
                />
                <P>
                  Each row&apos;s item is reactive. Replace one dict with an edited copy that has the same key, and the
                  row is kept while only its changed text is rewritten.
                </P>
                <H3>Components as rows</H3>
                <P>A component can be a row, keyed like an element:</P>
                <CodeBlock lang="python" code={`ul([TaskRow(task, key=task["id"], on_toggle=toggle) for task in tasks])`} />
                <P>
                  The list moves each row as one DOM node, so a component used as a row must return exactly one element.
                  The compiler checks this and reports it at the call.
                </P>
      </>
    ),
  },
  helpers: {
    title: "Helpers and constants",
    body: () => (
      <>
                <P>
                  Constants and plain functions at the top of a file keep logic out of the view. They compile to a
                  JavaScript <C>const</C> and a JavaScript function. A helper is plain Python, run each time it is called:
                </P>
                <CodeBlock
                  lang="python"
                  code={`TAX = 0.2


def money(amount, places=2):
    rounded = round(amount, places)
    return "$" + f"{rounded:,.2f}"


def summary(orders):
    counts = {}
    total = 0
    for order in orders:
        if order["status"] == "cancelled":
            continue
        counts[order["status"]] = counts.get(order["status"], 0) + 1
        try:
            total += float(order["amount"])
        except ValueError:
            pass
    return {"counts": counts, "total": total}


@component
def Total():
    price, set_price = state(19.99)
    return p(f"With tax: {money(price * (1 + TAX))}")`}
                />
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["A helper is plain Python", <><C key="a">if</C>/<C key="b">elif</C>/<C key="c">else</C>, <C key="d">for</C> and <C key="e">while</C> with <C key="f">break</C>, <C key="g">continue</C> and <C key="p">else</C>, <C key="h">try</C>/<C key="i">except</C>/<C key="q">else</C>/<C key="j">finally</C>, <C key="k">raise</C>, <C key="r">assert</C>, any number of <C key="l">return</C>s (falling off the end returns <C key="m">None</C>), <C key="n">x += 1</C> and <C key="o">a, b = b, a + b</C>. From 0.9.0; the <C key="s">else</C> clauses and <C key="t">assert</C> from 0.19.0.</>],
                    ["It changes only what it made", <>A list, dict or set the helper made itself (<C key="a">rows = []</C>, <C key="b">mine = list(items)</C>) can change: <C key="c">append</C>, <C key="d">extend</C>, <C key="e">insert</C>, <C key="f">pop</C>, <C key="g">remove</C>, <C key="h">update</C>, <C key="i">add</C>, <C key="m">sort</C>, <C key="n">setdefault</C>, <C key="j">xs[i] = v</C>, <C key="k">counts[k] += 1</C>, <C key="l">del d[k]</C>, and <C key="o">groups.setdefault(k, []).append(x)</C>. Changing one it was given is a compile error that says which copy to change, <C key="p">{"mine = {**prices}"}</C> for a dict: Python would change the caller&apos;s value too, and that value may be live.</>],
                    ["Errors are Python's", <>Reading a local before it is set raises <C key="a">UnboundLocalError</C>; <C key="b">except LookupError</C> catches a <C key="c">KeyError</C>; in <C key="d">except ValueError as e</C>, <C key="e">e</C> holds the message, what <C key="f">str(e)</C> gives in Python.</>],
                    ["Calls are checked", "A missing, extra, unknown or repeated argument is a compile error at the call, as for components."],
                    ["Live values flow through", <><C key="a">p(money(price))</C> updates when <C key="b">price</C> changes. A helper can&apos;t read state, or <A key="c" href="/docs/shared-state">shared state</A>, so it depends only on its arguments.</>],
                    ["Order matters for constants", <>A constant can use only what is defined above it. A helper&apos;s body can call helpers defined anywhere in the file.</>],
                    ["They import", <><C key="a">from lib.money import money, TAX</C>. A file may hold only helpers; the file you compile still needs a component.</>],
                    ["Taken names stay taken", <>A helper can&apos;t be called <C key="a">span</C> or <C key="b">max</C>. A prop or state with a constant&apos;s name shadows it.</>],
                  ]}
                />
                <H3 id="more">match, generators, *args and inner functions</H3>
                <P>From 0.19.0, a helper also takes:</P>
                <CodeBlock
                  lang="python"
                  code={`def describe(event):
    match event:
        case {"type": "click", "x": x, "y": y}:
            return f"click at {x}, {y}"
        case {"type": "key", "key": "Enter" | "Return"}:
            return "enter"
        case [first, *rest]:
            return f"{first} and {len(rest)} more"
        case _:
            return "something else"


def countdown(n):
    while n > 0:
        yield n
        n -= 1


def total(first, *rest, scale=1, **extra):
    return (first + sum(rest)) * scale


def counter():
    count = 0

    def bump():
        nonlocal count
        count += 1
        return count

    return [bump(), bump()]`}
                />
                <Table
                  head={["Statement", "Detail"]}
                  rows={[
                    [<C key="a">match</C>, <>Values and <C key="b">None</C>/<C key="c">True</C>/<C key="d">False</C>, sequences with <C key="e">*rest</C> (never a <C key="f">str</C>), mappings with <C key="g">**rest</C>, classes (<C key="h">case int(n):</C>, <C key="i">case Point(x=0, y=y):</C>), <C key="j">|</C>, <C key="k">as</C>, <C key="l">_</C> and <C key="m">if</C> guards. Alternatives that bind different names, and a case that can never be reached, are compile errors, as in Python.</>],
                    ["Generators", <><C key="a">yield</C>, <C key="b">yield from</C>, <C key="c">iter()</C> and <C key="d">next()</C>, with <C key="e">StopIteration</C> and <C key="f">next(it, default)</C>. <C key="g">for</C>, <C key="h">next</C>, <C key="i">in</C>, <C key="j">any</C> and <C key="k">all</C> take a value at a time; <C key="l">list</C>, <C key="m">sum</C>, <C key="n">zip</C> and the rest take all of it, so give those a generator that ends.</>],
                    [<><C key="a">*args</C>, <C key="b">**kwargs</C>, <C key="c">/</C></>, <>In a helper&apos;s parameters and its calls: <C key="d">total(1, *xs, **options)</C>. On a component, a <C key="e">*</C> parameter holds its children (see <A key="f" href="/docs/children">Children</A>); <C key="g">**kwargs</C> and <C key="h">/</C> can&apos;t be its props.</>],
                    ["Functions inside functions", <>Recursive ones too, with <C key="a">nonlocal</C>. <C key="b">global NAME</C> sets a constant of the file.</>],
                    [<C key="a">with</C>, <><C key="b">with suppress(KeyError):</C> from <C key="c">contextlib</C>, and <C key="d">with</C> on an object of your own with <C key="e">__enter__</C> and <C key="f">__exit__</C> (see <A key="g" href="/docs/classes">Classes</A>).</>],
                  ]}
                />
                <P>
                  Every helper statement here is checked against CPython: 350 helper calls, run in CPython and compiled by
                  spidder, give the same answers or raise the same errors.
                </P>
                <Callout kind="note" title="A helper or a computed value?">
                  Both name a calculation. A <A href="/docs/computed">computed value</A> lives in one component and is worked out
                  once per change. A helper can be shared and imported, and runs wherever it is called.
                </Callout>
      </>
    ),
  },
  classes: {
    title: "Classes",
    body: () => (
      <>
                <P>
                  From 0.19.0, a class at the top of a file may have <C>__init__</C>, methods, <C>@property</C>,{" "}
                  <C>@staticmethod</C>, <C>@classmethod</C>, class attributes and one base class, with <C>super()</C>.{" "}
                  <C>ABC</C> and <C>@abstractmethod</C> stop an abstract class being made. Each compiles to a JavaScript
                  class.
                </P>
                <CodeBlock
                  lang="python"
                  code={`class Money:
    def __init__(self, cents, currency="EUR"):
        self.cents = cents
        self.currency = currency

    @classmethod
    def of(cls, amount):
        return cls(round(amount * 100))

    @property
    def amount(self):
        return self.cents / 100

    def __add__(self, other):
        return Money(self.cents + other.cents, self.currency)

    def __str__(self):
        return f"{self.amount:.2f} {self.currency}"


total = sum([Money.of(4.5), Money.of(2)], Money(0))
str(total)                            # '6.50 EUR'`}
                />
                <H3>Dunder methods</H3>
                <P>The methods Python calls for you work too:</P>
                <Table
                  head={["Methods", "For"]}
                  rows={[
                    [<><C key="a">__str__</C>, <C key="b">__repr__</C></>, <><C key="c">str()</C>, f-strings, text on the page, and <C key="d">repr()</C></>],
                    [<><C key="a">__eq__</C>, <C key="b">__hash__</C></>, <><C key="c">==</C>, sets and dict keys. A class with neither compares and hashes by identity, as Python&apos;s does</>],
                    [<><C key="a">__lt__</C>, <C key="b">__gt__</C></>, <><C key="c">&lt;</C>, <C key="d">sorted</C>, <C key="e">min</C> and <C key="f">max</C></>],
                    [<><C key="a">__add__</C>, <C key="b">__sub__</C>, <C key="c">__mul__</C>, <C key="d">__truediv__</C>, <C key="e">__floordiv__</C>, <C key="f">__mod__</C>, <C key="g">__or__</C>, <C key="h">__and__</C></>, <>The operators, with their <C key="i">__r...__</C> forms; <C key="j">__neg__</C>, <C key="k">__pos__</C> and <C key="l">__abs__</C></>],
                    [<><C key="a">__bool__</C>, <C key="b">__len__</C>, <C key="c">__contains__</C>, <C key="d">__getitem__</C></>, <><C key="e">if obj:</C>, <C key="f">len()</C>, <C key="g">in</C> and <C key="h">obj[k]</C></>],
                    [<><C key="a">__iter__</C>, <C key="b">__next__</C>, <C key="c">__enter__</C>, <C key="d">__exit__</C></>, <><C key="e">for</C> loops, and <C key="f">with</C></>],
                  ]}
                />
                <H3>Dataclasses, Enum, TypedDict and errors</H3>
                <List>
                  <li>
                    <Strong>
                      <C>@dataclass</C>
                    </Strong>{" "}
                    records may have methods, <C>__post_init__</C>, a base class, <C>ClassVar</C> attributes,{" "}
                    <C>order=True</C> and <C>frozen=True</C>. A plain record of fields compiles as before.
                  </li>
                  <li>
                    <Strong>
                      <C>Enum</C>
                    </Strong>
                    , with <C>auto()</C>: <C>Color.RED</C>, <C>Color(&quot;red&quot;)</C>, <C>Color[&quot;RED&quot;]</C>,{" "}
                    <C>.name</C>, <C>.value</C>, <C>for c in Color</C>, <C>len(Color)</C>, and an equal value makes an
                    alias.
                  </li>
                  <li>
                    <Strong>
                      <C>TypedDict</C>
                    </Strong>{" "}
                    is a dict whose keys are checked when it compiles: <C>Movie(title=&quot;Up&quot;)</C> is missing{" "}
                    <C>year</C>. Nothing is added to the bundle for it.
                  </li>
                  <li>
                    <Strong>Error classes</Strong>: <C>class NotFound(LookupError): pass</C> is raised and caught as
                    Python&apos;s are, <C>except LookupError</C> included.
                  </li>
                  <li>
                    <C>type()</C>, <C>isinstance()</C>, <C>issubclass()</C>, <C>getattr()</C> and <C>hasattr()</C> work
                    on your classes.
                  </li>
                </List>
                <H3 id="changing">Changing an object</H3>
                <P>
                  spidder never changes a live value in place: a component&apos;s state must change through its setter, or
                  the page wouldn&apos;t hear about it. So an object can be changed only where it is certain no one else
                  holds it. A method that sets <C>self.x</C>, or changes it in place, changes the object. It may be called:
                </P>
                <List>
                  <li>
                    on <C>self</C>, in another method;
                  </li>
                  <li>
                    on an object the function made itself, <C>s = Stack()</C>;
                  </li>
                  <li>
                    on <C>self.attr</C>, when the class always gives <C>attr</C> an object of its own.
                  </li>
                </List>
                <P>
                  Anywhere else, for example on a parameter or on state, the call is a compile error. Give the class a
                  method that returns a new object instead, which is what a setter needs anyway:
                </P>
                <CodeBlock
                  lang="python"
                  code={`class Stack:
    def __init__(self, items=None):
        self.items = list(items) if items else []

    def pushed(self, item):               # a new Stack: safe on state
        return Stack(self.items + [item])


stack, set_stack = state(Stack())
button("Push", on_click=lambda: set_stack(stack.pushed(len(stack.items))))`}
                />
                <H3>Not compiled yet</H3>
                <P>
                  <C>IntEnum</C>, <C>StrEnum</C> and <C>Flag</C>; an error class&apos;s own attributes (
                  <C>except NotFound as e</C> gives the message, as for every error); <C>__call__</C>,{" "}
                  <C>__setitem__</C>, <C>__getattr__</C> and <C>__format__</C>; <C>NotImplemented</C>; and builtin types
                  as values (<C>x = int</C>; use <C>type(x).__name__</C>). An object printed with no <C>__repr__</C> shows{" "}
                  <C>&lt;Stack object&gt;</C>, with no address.
                </P>
      </>
    ),
  },
  props: {
    title: "Props",
    body: ({ tasksPy, badgeJs }) => (
      <>
                <P>
                  A component&apos;s parameters are its props. Pass them by calling it, exactly as you would call the
                  function: positionally, by keyword, or not at all when there is a default.
                </P>
                <CodeBlock
                  lang="python"
                  code={`@component
def Badge(label: str, tone: str = "slate", *, large: bool = False):
    return span(label, className="text-lg" if large else "text-xs")


Badge("New")                                   # tone="slate", large=False
Badge("New", "green")                          # positional
Badge(label="New", tone="green", large=True)   # by keyword (large must be)
Badge(f"Count {count}")                        # updates when count changes`}
                />
                <P>
                  Python&apos;s own binding rules decide which argument goes where, including keyword-only parameters
                  after <C>*</C>. A <C>*</C> parameter, such as <C>*children</C>, holds the elements passed by
                  position after the others (see <A href="/docs/children">Children</A>). A component can&apos;t take{" "}
                  <C>**kwargs</C> or positional-only parameters yet; a <A href="/docs/helpers#more">helper</A> can.
                </P>

                <H3>Try it: a list of components</H3>
                <P>
                  Three components in one file: <C>Tasks</C> owns the list, each <C>TaskRow</C> is a keyed row, and{" "}
                  <C>Badge</C> shows the status. Toggle a task and the counter goes up by four: the class on its text, the
                  badge&apos;s text and the badge&apos;s class, plus the task&apos;s text written again with the same
                  words. Nothing is rebuilt and no other row is touched. (That last write is a known gap, listed
                  under <A href="/docs/limitations">Limitations</A>.)
                </P>
                <CodeBlock lang="python" title="tasks.py" code={tasksPy} />
                <LiveExample src="/live/docs_tasks.js" exportName="Tasks" title="tasks.py, compiled and running" />

                <H3>Props stay surgical</H3>
                <P>
                  A component&apos;s body still runs once, so a prop can&apos;t be handed over as a plain value: the
                  badge would show &quot;open&quot; forever. Instead each prop is passed as a <Strong>getter</Strong>, a
                  function that returns its current value. Here is <C>Badge</C>, compiled:
                </P>
                <CodeBlock lang="javascript" title="tasks.js (Badge)" code={badgeJs} mark={[lineOf(badgeJs, "label()")]} />
                <P>
                  <C>label()</C> is called inside the effect that writes the text, so the effect subscribes to whatever
                  the caller&apos;s expression reads. When a task is toggled, the parent&apos;s state notifies the
                  badge&apos;s effect directly. Neither <C>TaskRow</C> nor <C>Badge</C> runs again: at run time the
                  component boundary disappears. This is the approach Solid.js takes.
                </P>

                <H3>Type hints are used</H3>
                <P>A prop&apos;s hint tells the compiler how to apply Python&apos;s rules to it, and what a call must pass.</P>
                <Table
                  head={["Hint", "What the compiler does with it"]}
                  rows={[
                    [<><C key="a">str</C>, <C key="b">int</C>, <C key="c">float</C>, <C key="d">bool</C>, <C key="e">Optional[str]</C></>, "Nothing extra: JavaScript already agrees with Python here"],
                    [<><C key="a">list</C>, <C key="b">list[dict]</C></>, <><C key="c">not items</C> uses Python&apos;s truthiness, so an empty list is falsy</>],
                    [<C key="a">dict</C>, <>Python truthiness, and <C key="b">==</C> compares by value</>],
                    [<C key="a">Callable[[int], None]</C>, "A callback taking exactly one argument"],
                    ["None, or anything else", "Python's rules are applied at run time, to be safe"],
                  ]}
                />
                <P>
                  <C>str | None</C> means the same as <C>Optional[str]</C>. With no hint, a default does the same job:{" "}
                  <C>names=[]</C> is a list.
                </P>

                <H3>Calls are checked</H3>
                <P>
                  Every component in the file is known before any is compiled, so each call is checked against the
                  signature it calls. Each of these is a compile error with a line number:
                </P>
                <List>
                  <li>a prop the component doesn&apos;t have, or a missing required one</li>
                  <li>too many positional arguments, or the same prop given twice</li>
                  <li>
                    a value whose type contradicts the hint, such as a list for <C>label: str</C>
                  </li>
                  <li>
                    elements passed to any parameter other than <C>children</C> or a <C>*</C> one, or a lambda to a
                    value prop
                  </li>
                  <li>a parameter named twice, which Python rejects too (from 0.20.4)</li>
                  <li>a state value with the same name as a prop</li>
                </List>
                <P>
                  See them in <A href="/docs/errors">Compiler errors</A>.
                </P>
      </>
    ),
  },
  children: {
    title: "Children",
    body: () => (
      <>
                <P>
                  A <C>*</C> parameter, such as <C>*children</C>, holds elements instead of a value: it takes the
                  call&apos;s extra positional arguments, as in Python, so a component takes its children straight in
                  the brackets, as an element does. The component places them wherever it likes in its view. From
                  0.20.4.
                </P>
                <CodeBlock
                  lang="python"
                  code={`@component
def Card(title: str, *children):
    return div(h2(title), children, className="rounded-xl border p-6")


Card(
    "Counter",
    p(f"Clicked {count} times"),
    button("+1", on_click=lambda: set_count(count + 1)),
)`}
                />
                <P>
                  A parameter named <C>children</C> holds elements too, passed by name:{" "}
                  <C>{'Card("Counter", children=[...])'}</C>, with <C>def Card(title: str, children=None)</C>. A
                  component that takes both declares both, and places both:
                </P>
                <CodeBlock
                  lang="python"
                  code={`GAP = {"sm": "gap-2", "md": "gap-4", "lg": "gap-6"}


@component
def Stack(*items, children=None, gap: str = "md"):
    return div(items, children, className="flex flex-col " + GAP[gap])


Stack(p("a"), p("b"), gap="lg")      # by position
Stack(children=[p("a"), p("b")])     # by name: both are valid Python, for editors too`}
                />
                <List>
                  <li>
                    <Strong>Built where it is placed.</Strong> If the card shows <C>children</C> only under a condition, a
                    hidden slot is never built, and it is disposed when hidden again.
                  </li>
                  <li>
                    <Strong>Still the caller&apos;s code.</Strong> The children read the caller&apos;s state, so{" "}
                    <C>{'p(f"Clicked {count} times")'}</C> updates in place when the caller&apos;s <C>count</C> changes.
                  </li>
                  <li>
                    <Strong>Python decides where each argument goes.</Strong> The arguments before a <C>*</C> parameter
                    fill the declared ones first, so in <C>{'Card(p("a"))'}</C>, <C>{'p("a")'}</C> is the{" "}
                    <C>title</C>, and is refused there. A <C>*children</C> parameter can&apos;t be filled by name, and{" "}
                    <C>*children, children=None</C> names one parameter twice: each is a compile error that says so.
                  </li>
                  <li>
                    <Strong>Only <C>children</C> or a <C>*</C> parameter takes elements as they are.</Strong> Passing
                    elements to any other parameter is a compile error that says so. For elements built from values the component gives,
                    such as a button in each row of a list, see{" "}
                    <A href="/docs/builders">Props that build elements</A>.
                  </li>
                </List>
      </>
    ),
  },
  callbacks: {
    title: "Callbacks",
    body: () => (
      <>
                <P>
                  A callback is how a child tells its parent something. A parameter is a callback when its name starts
                  with <C>on_</C> or its hint is <C>Callable</C>.
                </P>
                <CodeBlock
                  lang="python"
                  code={`@component
def Picker(on_pick: Callable[[str], None]):
    return div(
        button("Red", on_click=lambda: on_pick("red")),
        button("Blue", on_click=lambda: on_pick("blue")),
    )


@component
def Toolbar(on_pick: Callable[[str], None]):
    return Picker(on_pick=on_pick)           # passed on unchanged


Toolbar(on_pick=lambda c: set_color(c))      # the parent owns the state`}
                />
                <List>
                  <li>
                    The caller passes a <C>lambda</C>, which can take parameters, or another component&apos;s callback,
                    unchanged.
                  </li>
                  <li>
                    With a <C>Callable[[...], None]</C> hint, calling it with the wrong number of arguments is a compile
                    error.
                  </li>
                  <li>
                    State read inside a callback is read when it is called, so it always sees the current value.
                  </li>
                  <li>
                    <C>= None</C> makes a callback optional. Test it before you call it: <C>if on_open:</C> in a handler
                    (new in 0.23.0), or <C>... if on_open else None</C> in the view.
                  </li>
                  <li>
                    A callback passed straight to an element&apos;s handler receives what that event gives: nothing for{" "}
                    <C>button(on_click=on_delete)</C>, the text for <C>input(on_input=on_text)</C>. That is how{" "}
                    <C>spidder.ui</C>&apos;s <C>TextField</C> passes typing up to you.
                  </li>
                </List>
      </>
    ),
  },
  builders: {
    title: "Props that build elements",
    body: () => (
      <>
                <P>
                  <C>children</C> holds elements the caller builds once. Sometimes a component needs elements{" "}
                  <Strong>for each of its rows</Strong>: a Delete button in every row of a table, a badge beside some
                  names. Only the component knows the rows; only the caller knows what to put in them. A prop hinted{" "}
                  <C>Callable[[...], Element]</C> joins the two: the caller passes a lambda that builds elements, and the
                  component calls it with each row. New in 0.7.0.
                </P>
                <CodeBlock
                  lang="python"
                  code={`from typing import Callable
from spidder import component, state, Element, ul, li, span, button


@component
def Board(players: list, action: Callable[[dict], Element] = None):
    return ul([
        li(
            span(player["name"]),
            action(player) or span("resting") if action else span("resting"),
            key=player["id"],
        )
        for player in players
    ])


@component
def Game():
    players, set_players = state(PLAYERS)
    return Board(
        players,
        action=lambda player: button("Rest", on_click=lambda: set_players(
            [{**x, "playing": False} if x["id"] == player["id"] else x for x in players]))
        if player["playing"] else None,
    )`}
                />
                <H3>The component&apos;s side</H3>
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["The hint", <><C key="a">Callable[[dict], Element]</C>: the types it is given, then <C key="b">Element</C>, from <C key="c">spidder</C>. <C key="d">Callable[[dict, str], Element]</C> takes two. The result can be written <C key="e">Element | None</C> or <C key="f">Optional[Element]</C>, and the whole hint wrapped in <C key="g">Optional[...]</C>. <C key="h">Callable[..., Element]</C> works too, but then the number of arguments isn&apos;t checked.</>],
                    ["The default", <><C key="a">= None</C> makes it optional. Any other default is a compile error. With no default, every caller must pass one.</>],
                    ["Calling it", <>In the view, where an element goes: <C key="a">action(player)</C>. The compiler checks that it is called with as many arguments as the hint says.</>],
                    ["Your own, for None", <><C key="a">action(player) or span(...)</C> shows the span wherever the lambda gives <C key="b">None</C>.</>],
                    ["Optional props", <>Calling it when the caller passed none raises <C key="a">TypeError: &apos;NoneType&apos; object is not callable</C>, as in Python. Test it first: <C key="b">action(player) or own if action else own</C>.</>],
                    ["Passing it on", <><C key="a">Inner(rows, action=action)</C> hands the caller&apos;s lambda to another component, unchanged.</>],
                    ["Only in the view", <>It builds elements, so it can&apos;t be used as a value: <C key="a">p(action)</C> or <C key="b">x = action(row)</C> is a compile error.</>],
                  ]}
                />
                <H3>The caller&apos;s side</H3>
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["A lambda", <>It takes as many parameters as the hint says, and returns elements, a component call, or <C key="a">None</C>. Anything else, such as <C key="b">action=button(&quot;Hi&quot;)</C>, is a compile error that shows the right form.</>],
                    ["Choosing", <><C key="a">X if test else None</C> builds <C key="b">X</C> for some rows and leaves the rest to the component. Tests can be chained: <C key="c">A if key == &quot;id&quot; else B if row[&quot;vip&quot;] else None</C>.</>],
                    ["Your state", <>The lambda is the caller&apos;s code: it reads the caller&apos;s state, and its handlers call the caller&apos;s setters.</>],
                  ]}
                />
                <H3>How it updates</H3>
                <List>
                  <li>
                    <Strong>What the lambda is given is live.</Strong> When a row&apos;s data changes, what the lambda
                    built updates in place, like any list row: a name in it is rewritten, nothing is built again.
                  </li>
                  <li>
                    <Strong>Swapped only when the choice changes.</Strong> When a test such as <C>player[&quot;playing&quot;]</C>{" "}
                    flips, the cell swaps between the lambda&apos;s elements and the component&apos;s own. Other changes
                    to the row leave it in place.
                  </li>
                  <li>
                    <Strong>
                      <C>spidder explain</C> shows it.
                    </Strong>{" "}
                    The lambda&apos;s values are listed under the caller as <C>given by Board&apos;s `action`</C>, with
                    the wires they drive, such as <C>which branch of Board&apos;s `action` builds</C>.
                  </li>
                </List>
                <P>
                  <C>spidder.ui</C>&apos;s <A href="/components/table">Table</A> takes one, <C>cell=</C>, from{" "}
                  <C>spidder-ui</C> 0.2.0. The tutorial&apos;s{" "}
                  <A href="/docs/learn/builders">Props that build elements</A> chapter builds both, step by step.
                </P>
      </>
    ),
  },
  lifetime: {
    title: "Lifetime",
    body: () => (
      <>
                <P>
                  A component&apos;s <Strong>lifetime</Strong> runs from when it appears on the page to when it leaves: hidden
                  by a conditional, its list row removed, or the app unmounted. Four functions run code over that span. Each
                  is a statement in the component&apos;s body, and takes a lambda with no parameters, or the name of a function that
                  needs none:
                </P>
                <CodeBlock
                  lang="python"
                  code={`@component
def Clock():
    seconds, set_seconds = state(0)
    ready, set_ready = state(False)
    every(1, lambda: set_seconds(seconds + 1))   # stops by itself when the clock leaves
    on_mount(lambda: set_ready(True))           # once, after it is on the page
    return p(f"{seconds}s" if ready else "Starting...")`}
                />
                <Table
                  head={["Function", "Runs"]}
                  rows={[
                    [<C key="a">on_mount(lambda: ...)</C>, "once, after the component is built and inserted in the page"],
                    [<C key="a">on_cleanup(lambda: ...)</C>, "once, when it leaves; also for a component removed before it was mounted"],
                    [<C key="a">every(seconds, lambda: ...)</C>, "repeatedly, while it is on the page"],
                    [<C key="a">after(seconds, lambda: ...)</C>, "once, seconds after it appears, unless it left first"],
                  ]}
                />
                <List>
                  <li>
                    <Strong>Nothing to clean up.</Strong> Timers belong to their component, through the same ownership that
                    disposes its wires, and stop when it leaves. A component removed before it finishes mounting runs
                    neither <C>on_mount</C> nor its timers.
                  </li>
                  <li>
                    <Strong>No dependency list.</Strong> The body runs once, and each lambda reads live values when it runs,
                    so it always sees the current ones.
                  </li>
                  <li>
                    The lambda&apos;s body is like a handler&apos;s: a call, a tuple of calls, or a call in a conditional.
                  </li>
                  <li>
                    <Strong>By name.</Strong> A <C>def</C> of the component&apos;s, a <C>reload</C> or a callback prop goes
                    in as it is, <C>every(1, tick)</C>, with no brackets. New in 0.23.0; before, it needed a lambda.
                  </li>
                </List>
                <Callout kind="note" title="Timing">
                  Timers use the browser&apos;s. <C>every(1, ...)</C> asks for once a second; a background tab may run it
                  less often.
                </Callout>
                <P>
                  The tutorial&apos;s <A href="/docs/learn/lifetime">Lifetime</A> chapter builds a stopwatch and a
                  self-closing notice.
                </P>
      </>
    ),
  },
  fetching: {
    title: "Fetching data",
    body: () => (
      <>
                <P>
                  <C>fetch(url)</C> loads data from a server and gives three live values, or four with <C>reload</C>:
                </P>
                <CodeBlock
                  lang="python"
                  code={`users, loading, error = fetch("/api/users")
user, loading, error, reload = fetch(f"/api/users/{user_id}")`}
                />
                <Table
                  head={["Value", "Holds"]}
                  rows={[
                    ["data (first name)", <>The parsed JSON, or the text for a text response. <C key="a">None</C> until it arrives.</>],
                    [<C key="a">loading</C>, <><C key="b">True</C> while a request is out</>],
                    [<C key="a">error</C>, <>A message when it fails, such as <C key="b">&quot;404 Not Found&quot;</C>; otherwise <C key="c">None</C>. From 0.19.1 it goes on with what the server said, if it sent a short message: <C key="d">&quot;422 Unprocessable Content: name is required&quot;</C>.</>],
                    [<C key="a">reload</C>, <>Optional. Fetches again: <C key="b">lambda: reload()</C>, or <C key="c">on_click=reload</C></>],
                  ]}
                />
                <H3>Fetching again</H3>
                <P>
                  The URL is a live value. When it reads state, as <C>f&quot;/api/users/{"{user_id}"}&quot;</C> reads{" "}
                  <C>user_id</C>, changing that state fetches again. There is no dependency list: the dependency is read
                  from the code, and <C>spidder explain</C> shows it as a wire to &quot;the URL <C>user</C> fetches&quot;.
                  Two changes in one handler make one request, for the final URL.
                </P>
                <H3>What spidder handles</H3>
                <Table
                  head={["Problem", "What happens"]}
                  rows={[
                    ["Answers out of order", "A superseded request is cancelled, and any answer to it is ignored. Only the newest request can write."],
                    ["Leaving mid-request", "The request is cancelled when its component leaves, and nothing is written afterwards."],
                    ["Nothing to fetch yet", <>A URL of <C key="a">None</C> fetches nothing: <C key="b">fetch(f&quot;/u/{"{id}"}&quot; if id else None)</C></>],
                  ]}
                />
                <P>
                  Show the three states with a conditional, or with <C>AsyncView</C> from the{" "}
                  <A href="/docs/library">component library</A>:
                </P>
                <CodeBlock
                  lang="python"
                  code={`AsyncView(loading, error, ul([li(u["name"], key=u["id"]) for u in users]))`}
                />
                <H3 id="retries">When the network fails</H3>
                <P>
                  <C>retries=3</C> tries again when the network fails or the server answers 408, 429, 500, 502, 503 or
                  504, which say to try later: after 0.5 seconds, then 1, then 2, or as long as a{" "}
                  <C>Retry-After</C> header asks, up to 30. <C>loading</C> stays <C>True</C> meanwhile, and the error is
                  the last attempt&apos;s. Any other answer, a 404 included, is the answer. Leaving the component stops
                  the retries, waiting or not. From 0.19.0.
                </P>
                <CodeBlock lang="python" code={`users, loading, error = fetch("/api/users", retries=3)`} />
                <P>
                  The count is a whole number from 0 to 10, or a value read when the request is made. The sending
                  functions take it too: see <A href="/docs/sending#optimistic">Sending data</A>.
                </P>
                <Callout kind="note" title="Reads only">
                  <C>fetch</C> makes GET requests, with no caching. To change data, see{" "}
                  <A href="/docs/sending">Sending data</A>. Browsers refuse <C>fetch</C> from a page opened as a{" "}
                  <C>file://</C> path: use <C>spidder dev</C> or serve <C>dist/</C>.
                </Callout>
                <P>
                  The tutorial&apos;s <A href="/docs/learn/fetching">Loading data</A> chapter builds a team list with
                  details, running live.
                </P>
      </>
    ),
  },
  sending: {
    title: "Sending data",
    body: () => (
      <>
                <P>
                  <C>post</C>, <C>put</C>, <C>patch</C> and <C>delete</C> give a <Strong>function that sends</Strong>, and
                  the values that follow it. Nothing is sent until you call the function, usually from a click or a
                  submit:
                </P>
                <CodeBlock
                  lang="python"
                  code={`todos, loading, error, reload = fetch("/api/todos")
create, creating, create_error = post("/api/todos", then=reload)

form(
    input(value=text, on_input=lambda t: set_text(t)),
    button("Add", type="submit", disabled=creating),
    on_submit=lambda: create({"text": text}),
)`}
                />
                <Table
                  head={["Name or keyword", "Is"]}
                  rows={[
                    [<C key="a">create(body)</C>, <>sends. A dict or list goes as JSON, a string as text, no argument as no body.</>],
                    [<C key="a">creating</C>, <><C key="b">True</C> while its request is out. Calls made meanwhile are ignored, so a double click sends once.</>],
                    [<C key="a">create_error</C>, <>a message such as <C key="b">&quot;500 Internal Server Error&quot;</C>, or <C key="c">None</C>. From 0.19.1 it goes on with what the server said, if it sent a short message: <C key="d">&quot;422 Unprocessable Content: name is required&quot;</C>. Match on the status with <C key="e">startswith</C>.</>],
                    ["a fourth name", "optional: the server's answer. An empty answer (204) is None."],
                    [<C key="a">then=</C>, <>runs after a success: <C key="b">reload</C>, a callback prop, a setter, a lambda that receives the answer, or a <C key="c">def</C> of the component&apos;s with at most one parameter (from 0.19.1). Not after a failure.</>],
                    [<C key="a">headers=</C>, <>a dict of headers. <C key="b">fetch</C> takes it too; a header that reads state refetches when it changes.</>],
                    [<C key="a">credentials=</C>, <><C key="b">&quot;omit&quot;</C>, <C key="c">&quot;same-origin&quot;</C> or <C key="d">&quot;include&quot;</C>. <C key="e">fetch</C> takes it too.</>],
                    [<C key="a">retries=</C>, <>how many more times to try when the network fails or the server is busy, from 0 to 10. <C key="b">fetch</C> takes it too. From 0.19.0; see <A key="c" href="/docs/fetching#retries">Fetching data</A>.</>],
                    [<C key="a">optimistic=</C>, <>runs as the request goes, to show the result at once; what it set goes back if the request fails. From 0.19.0; see below.</>],
                  ]}
                />
                <P>
                  The URL is read when the function is called, so a list row can declare its own{" "}
                  <C>delete(f&quot;/api/todos/{"{"}todo[&apos;id&apos;]{"}"}&quot;)</C>. Leaving the component cancels its request.
                </P>
                <H3 id="optimistic">Showing the result before the answer</H3>
                <P>
                  <C>optimistic=</C> runs as the request goes, with the body sent, so the page changes at once. If the
                  request fails, is cancelled, or its component leaves the page first, every value it set goes back:
                </P>
                <CodeBlock
                  lang="python"
                  code={`liked, set_liked = state(False)
like, liking, like_error = put("/api/like", optimistic=lambda on: set_liked(on))

button("Liked" if liked else "Like", on_click=lambda: like(not liked))`}
                />
                <P>
                  A value goes back only while it still holds what <C>optimistic=</C> gave it, so a change made since,
                  such as a reload&apos;s answer, is kept. Show <C>like_error</C>, so a like that didn&apos;t stick says
                  why. <C>optimistic=</C> takes a lambda of one parameter or a function, and only the sending functions
                  take it: <C>fetch</C> changes nothing, so it is a compile error there. From 0.19.0.
                </P>
                <P>
                  <C>retries=</C> works here as for <C>fetch</C>, but a server that received a <C>post</C> and failed to
                  answer may then see it twice: give <C>post</C> retries only where that is harmless.
                </P>
                <H3>Your backend in development</H3>
                <P>
                  <C>spidder dev --api http://127.0.0.1:5000</C>, or <C>api = &quot;...&quot;</C> under{" "}
                  <C>[tool.spidder]</C> in <C>pyproject.toml</C>, forwards every request under <C>/api/</C> to your
                  backend, with its method, headers and body, so the browser&apos;s cross-origin rules don&apos;t get in the
                  way. In production, serve <C>dist/</C> and the API from the same origin, or allow the site&apos;s origin
                  in the backend.
                </P>
                <P>
                  For a FastAPI backend, <C>spidder api</C> writes the addresses and the types for you: see{" "}
                  <A href="/docs/fastapi">A FastAPI backend</A>.
                </P>
                <P>
                  Files are sent the same way, as their bytes or in a form, with progress and <C>cancel()</C>: see{" "}
                  <A href="/docs/uploads">Files and uploads</A>.
                </P>
                <P>
                  An answer that takes long to make, such as an AI&apos;s reply, can show while it is still arriving: see{" "}
                  <A href="/docs/streaming">Streaming</A>.
                </P>
                <P>
                  The tutorial&apos;s <A href="/docs/learn/sending">Sending data</A> chapter builds a to-do list that saves,
                  running live against a stand-in server.
                </P>
      </>
    ),
  },
  streaming: {
    title: "Streaming",
    body: () => (
      <>
                <P>
                  <C>stream=</C> shows an answer <Strong>while it is still arriving</Strong>. Use it for answers that take
                  seconds to make: an AI&apos;s reply, the log of a deploy, the progress of an import. It goes on{" "}
                  <C>fetch</C>, <C>post</C>, <C>put</C> and <C>patch</C>. From 0.24.11.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import button, component, div, p, post


@component
def Summary():
    write, writing, error, summary = post("/api/summary", stream="text")
    return div(
        button("Summarise", on_click=lambda: write(), disabled=writing),
        button("Stop", on_click=write.cancel, disabled=not writing),
        p(summary or "Thinking…") if writing else p(summary),
        p(error, role="alert") if error else None,
    )`}
                />
                <P>The name says what the server sends:</P>
                <Table
                  head={["stream=", "The server sends", "The value"]}
                  rows={[
                    [<C key="a">&quot;text&quot;</C>, "plain text", <>text that grows, from <C key="b">&quot;&quot;</C></>],
                    [<C key="a">&quot;jsonl&quot;</C>, "JSON Lines: one JSON value on each line", <>a list that grows, from <C key="b">[]</C></>],
                  ]}
                />
                <P>
                  For an ordinary JSON answer, leave <C>stream=</C> out: it can&apos;t be read until it is whole.
                </P>
                <H3 id="stream-behaviour">What happens when</H3>
                <Table
                  head={["When", "What happens"]}
                  rows={[
                    ["A piece arrives", "The value grows, and the page follows. Pieces that come faster than the screen is drawn make one update."],
                    ["The answer ends", <><C key="a">writing</C> goes to <C key="b">False</C>, and <C key="c">then=</C> runs once, with the whole answer.</>],
                    [<C key="a">write.cancel()</C>, <>It stops, and what came stays. There is no error, and <C key="b">then=</C> doesn&apos;t run. The connection closes, so the server can stop too.</>],
                    ["The connection drops part-way", <><C key="a">error</C> says so, and what came stays.</>],
                    ["A line isn't JSON", <><C key="a">error</C> says which line, and what came before it stays.</>],
                    ["The server refuses, with a 401 or a 500", <><C key="a">error</C> says why, as without <C key="b">stream=</C>.</>],
                    [<C key="a">retries=</C>, "It tries again only before the first piece. After it, a second try could repeat what is on the page."],
                    [<>It is sent again, or <C key="a">fetch</C>&apos;s URL changes</>, "The value starts again from empty."],
                    ["The component leaves the page", "The request is cancelled."],
                  ]}
                />
                <H3 id="stream-load">When the page opens</H3>
                <P>
                  <C>fetch</C> starts by itself, so a log shows as soon as its page does:
                </P>
                <CodeBlock
                  lang="python"
                  code={`log, running, error = fetch(f"/api/deploys/{deploy_id}/log", stream="text")

pre(log or "Waiting for the first line…")`}
                />
                <H3 id="stream-records">Progress, a record at a time</H3>
                <P>
                  With <C>stream=&quot;jsonl&quot;</C> each line is a value of the list, and the last one is the newest:
                </P>
                <CodeBlock
                  lang="python"
                  code={`start, importing, error, steps = post("/api/customers/import", stream="jsonl")

p(f"{steps[-1]['done']} of {steps[-1]['total']}") if steps else None`}
                />
                <H3 id="stream-server">The server</H3>
                <P>
                  It needs nothing from spidder, only to send each piece when it has it. In FastAPI, return a{" "}
                  <C>StreamingResponse</C> over a function that yields:
                </P>
                <CodeBlock
                  lang="python"
                  title="server.py"
                  code={`import json

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


@app.post("/api/summary")
def summary():
    def words():
        for piece in ask_the_model():  # your AI provider's streaming call
            yield piece
    return StreamingResponse(words(), media_type="text/plain")


@app.post("/api/customers/import")
def import_customers():
    rows = read_rows()
    def steps():
        for done, row in enumerate(rows, start=1):
            save(row)
            if done % 50 == 0 or done == len(rows):
                yield json.dumps({"done": done, "total": len(rows)}) + "\\n"
    return StreamingResponse(steps(), media_type="application/x-ndjson")`}
                />
                <P>Keep an AI provider&apos;s key on the server. Anyone who opens a page can read what is in it.</P>
                <Callout kind="warning" title="Nothing appears until the end">
                  <P>
                    <C>spidder dev</C> passes each piece on as it comes. Online, a server in front of yours may collect them
                    first. nginx does, unless the answer has the header <C>X-Accel-Buffering: no</C>. Compression can do it
                    too, so leave it off for this address.
                  </P>
                </Callout>
                <H3 id="stream-tests">In tests</H3>
                <P>
                  <C>mock_fetch(pieces=)</C> answers in pieces, on the test&apos;s own clock, so no test really waits:
                </P>
                <CodeBlock
                  lang="python"
                  title="test_app.py"
                  code={`from spidder.testing import click, mock_fetch, render, wait

from app import Summary


def test_the_summary_grows():
    mock_fetch("/api/summary", method="POST", pieces=["Sales ", "rose."], delay=1, every=0.5)
    screen = render(Summary())
    click(screen.find(text="Summarise"))
    assert screen.has(text="Thinking…")
    wait(1)
    assert screen.has(text="Sales")
    wait(0.5)
    assert screen.has(text="Sales rose.")`}
                />
                <P>
                  For <C>&quot;jsonl&quot;</C>, give <C>pieces=</C> a list of dicts. <C>cut_off=True</C> loses the
                  connection after the last piece.
                </P>
                <H3 id="stream-limits">What it is not for</H3>
                <List>
                  <li>
                    <Strong>Talking both ways.</Strong> Chat between people, or a shared cursor, needs a WebSocket, which
                    spidder doesn&apos;t wrap yet: use one through <A href="/docs/javascript">JavaScript</A>.
                  </li>
                  <li>
                    <Strong>Server-sent events.</Strong> An answer in that format isn&apos;t read as events:{" "}
                    <C>&quot;text&quot;</C> would show its <C>data:</C> lines as they are. Send plain text or JSON Lines
                    from your own server.
                  </li>
                  <li>
                    <Strong>An upload&apos;s progress.</Strong> The fifth name of <C>post</C> can&apos;t go with{" "}
                    <C>stream=</C>. See <A href="/docs/uploads">Files and uploads</A>.
                  </li>
                </List>
                <P>
                  The tutorial&apos;s <A href="/docs/learn/streaming">Showing an answer as it arrives</A> chapter builds an
                  assistant with a Stop button and an import with progress, both running live.
                </P>
      </>
    ),
  },
  fastapi: {
    title: "A FastAPI backend",
    body: () => (
      <>
                <P>
                  A FastAPI backend describes itself: its routes, what each takes and what each gives.{" "}
                  <C>spidder api</C> turns that description into one Python file for your pages, so nobody types an address
                  or a field&apos;s name from memory, and a field the backend renames is marked in your code before anyone
                  opens the page. New in 0.23.9.
                </P>
                <P>
                  New to this? <A href="/guides/fastapi-frontend">A Python frontend for FastAPI</A> shows the idea with a small
                  app, and the tutorial&apos;s <A href="/docs/learn/fastapi">Connect a FastAPI backend</A> chapter builds a
                  backend and its page from two empty folders, step by step.
                </P>
                <H3 id="make">Make api.py</H3>
                <P>Save the description from the running backend, then make the file:</P>
                <CodeBlock
                  lang="bash"
                  title="Terminal"
                  code={`curl -o openapi.json http://127.0.0.1:8001/openapi.json
spidder api openapi.json --out web/api.py`}
                />
                <P>
                  Or name the app itself, as you do for uvicorn, from the folder you start the backend in. Both give the
                  same file:
                </P>
                <CodeBlock lang="bash" title="Terminal" code={`spidder api backend.main:app --out web/api.py`} />
                <Callout kind="warning" title="Naming the app runs the backend's code">
                  <P>
                    To read <C>backend.main:app</C>, spidder starts your project&apos;s Python and imports it, so it needs
                    whatever the backend needs to start. No other command does this: <C>spidder dev</C>,{" "}
                    <C>spidder build</C> and <C>spidder check</C> never run your backend. A saved <C>openapi.json</C> is only
                    read.
                  </P>
                </Callout>
                <P>
                  <C>api.py</C> holds a type for each model, and a function for the address of each route, named after the
                  route&apos;s own function. For a stock room with two routes:
                </P>
                <CodeBlock
                  lang="python"
                  title="web/api.py, in part"
                  code={`class Movement(TypedDict):
    by: int


class Product(TypedDict):
    id: int
    name: str
    in_stock: int
    supplier: str | None


def list_products_url(search: str | None = None, low: bool | None = None) -> str:
    """GET. Gives \`list[Product]\`."""
    return "/api/products" + _query([("search", search), ("low", low)])


def move_stock_url(product_id: int) -> str:
    """POST. Takes \`Movement\`, gives \`Product\`."""
    return "/api/products/" + _part(product_id, "product_id") + "/stock"`}
                />

                <H3 id="use">Use it in a page</H3>
                <P>
                  Import what the page needs by name, and give the address to the <C>fetch</C> and <C>post</C> you already
                  use:
                </P>
                <CodeBlock
                  lang="python"
                  title="web/stock.py"
                  code={`from typing import Callable

from spidder import button, component, div, fetch, p, post

from api import Movement, Product, list_products_url, move_stock_url


@component
def Row(product: Product, on_moved: Callable[[], None]):
    send, sending, error = post(move_stock_url(product["id"]), then=lambda saved: on_moved())

    def take_one():
        movement: Movement = {"by": -1}
        send(movement)

    return div(
        p(f"{product['name']}: {product['in_stock']}"),
        button("Take one", on_click=take_one, disabled=sending),
        p(error, role="alert") if error else None,
    )


@component
def Stock():
    data, loading, error, reload = fetch(list_products_url(low=True))
    products: list[Product] | None = data
    return div([Row(product, on_moved=reload, key=product["id"]) for product in products or []])`}
                />
                <P>
                  <Strong>Keep the line with the type</Strong>, <C>products: list[Product] | None = data</C>. The backend
                  answers with JSON, so on its own <C>data</C> could be anything. From that line, your editor knows the
                  fields and completes them, and spidder can say when one isn&apos;t there.
                </P>
                <P>
                  <C>search=None</C> leaves <C>search</C> out of the address. Sign-in stays in the page, with{" "}
                  <C>headers=</C> or <C>credentials=</C> on <C>fetch</C>, as in <A href="/docs/sending">Sending data</A>.
                </P>

                <H3 id="changes">When the backend changes</H3>
                <P>
                  Say the backend renames <C>in_stock</C> to <C>units_in_stock</C>. Make the file again, and each place that
                  still uses the old name is marked:
                </P>
                <CodeBlock
                  lang="bash"
                  title="Terminal"
                  code={`$ spidder api backend.main:app --out web/api.py
$ spidder check web/stock.py
warning: web/stock.py:17: \`Product\` has no field \`in_stock\`, did you mean \`units_in_stock\`?

Checked 2 files: 1 warning.`}
                />
                <P>
                  <C>spidder dev</C>, <C>spidder build</C> and your editor give the same warning. It is a warning, not an
                  error, so the app still builds. A field that may be missing is never marked for being read.
                </P>
                <P>Two things are not marked:</P>
                <List>
                  <li>
                    <Strong>Data without the typed line.</Strong> A loop over <C>data</C>, a list built from it or a field
                    read from it could hold anything, so spidder says nothing. Passing it to a component whose prop has the
                    type, as <C>Row(product: Product)</C> does, works too.
                  </li>
                  <li>
                    <Strong>A dict written straight into the call that sends it</Strong>, <C>send({"{"}&quot;yb&quot;: 1{"}"})</C>.
                    Give it its type first, as <C>take_one</C> does.
                  </li>
                </List>

                <H3 id="ci">In CI</H3>
                <P>
                  Commit <C>api.py</C>, and <C>openapi.json</C> with it. Don&apos;t change <C>api.py</C> by hand:{" "}
                  <C>spidder api</C> makes the whole file again, and only ever replaces a file it made. With <C>--check</C>{" "}
                  it writes nothing, and fails if the file isn&apos;t what the backend gives now, because it is old or
                  because someone changed a line:
                </P>
                <CodeBlock lang="bash" title="Terminal" code={`spidder api backend.main:app --out web/api.py --check`} />
                <P>
                  This imports the backend, so run it where the backend&apos;s own tests run. With a saved{" "}
                  <C>openapi.json</C> in place of the app, it only says that <C>api.py</C> matches that file: a backend that
                  changed after it was saved still passes. Use it only if another step checks that <C>openapi.json</C> is
                  current.
                </P>

                <H3 id="types">What becomes what</H3>
                <Table
                  head={["In the backend", "In api.py"]}
                  rows={[
                    [<>A date, a time, a UUID, a <C key="a">Decimal</C></>, <><C key="a">str</C>: that is how JSON carries them</>],
                    [<>A field that may be <C key="a">None</C></>, <C key="a">X | None</C>],
                    ["A field with a default", <><C key="a">X</C> in what a page reads, because FastAPI always sends it, and <C key="b">NotRequired[X]</C> in what it sends</>],
                    [<>A field with a <C key="a">default_factory</C></>, <><C key="a">NotRequired[X]</C>: FastAPI doesn&apos;t describe it. Read it with <C key="b">product.get(&quot;tags&quot;)</C></>],
                    ["A model that isn't the same coming in and going out", <>Two types: <C key="a">Product</C>, what a page reads, and <C key="b">ProductInput</C>, what it sends</>],
                    [<>A field named as a Python keyword, such as <C key="a">class</C></>, <>The same name: <C key="a">booking[&quot;class&quot;]</C></>],
                    ["A route that doesn't say what it gives", <><C key="a">Any</C>, and the command prints which routes those are</>],
                    ["Defaults, headers, keys, descriptions", "Nothing. The command prints which routes need a header"],
                  ]}
                />
                <P>
                  A route with <C>response_model_exclude_none=True</C>, or <C>response_model_exclude_unset=True</C>, leaves
                  fields out, and its description doesn&apos;t say so. Your editor can&apos;t warn you there: read them with{" "}
                  <C>.get()</C>.
                </P>
                <P>
                  A whole number above 9,007,199,254,740,991 loses its last digits in every browser. If your ids get that
                  large, send them as text.
                </P>

                <H3 id="values">Values in an address</H3>
                <P>
                  A value from a user, or from the page&apos;s own address, can&apos;t change which route is called. It is
                  escaped, and one that is empty, <C>.</C> or <C>..</C>, or has a <C>/</C> in it, is refused: nothing is
                  requested, and the page&apos;s <C>error</C> says which it was, such as{" "}
                  <C>id can&apos;t be &apos;&apos; in an address</C>. Escaping a <C>/</C> isn&apos;t enough, as most servers read{" "}
                  <C>%2F</C> as a <C>/</C> before they choose the route. So a route that takes a whole path,{" "}
                  <C>{"{"}path:path{"}"}</C>, needs its address written by hand.
                </P>
                <P>
                  A page&apos;s own address part is text, and an id in the backend is often a number. Write <C>int(id)</C>:
                </P>
                <CodeBlock
                  lang="python"
                  code={`@component
def ProductPage(id: str):
    data, loading, error, reload = fetch(get_product_url(int(id)))
    product: Product | None = data`}
                />
                <P>
                  For <C>/products/abc</C>, nothing is requested and <C>error</C> says that <C>abc</C> isn&apos;t a number.
                </P>

                <H3 id="path">A backend at another path</H3>
                <P>
                  <C>spidder dev</C> forwards addresses under <C>/api/</C>. If yours start with something else, or visitors
                  find the backend at a path such as <C>/shop</C>, set <C>api-path</C>. <C>spidder api</C> puts it in front of
                  every address, and <C>spidder dev</C> forwards what is under it, without the <C>/shop</C>, as a web server
                  in front of the backend does:
                </P>
                <CodeBlock
                  lang="bash"
                  title="pyproject.toml"
                  code={`[tool.spidder]
api = "http://127.0.0.1:8001"
api-path = "/shop"       # /shop/orders here is /orders on the backend`}
                />
                <P>
                  When a page asks for something that doesn&apos;t go to the backend, its <C>error</C> in{" "}
                  <C>spidder dev</C> says which of the two settings is missing.
                </P>

                <H3 id="server">What stays your backend&apos;s job</H3>
                <P>
                  The types help you write the page. Nothing checks them while the app runs, and anyone can call a route
                  without your page, so the backend must still check every request and who sent it. Routes your pages
                  don&apos;t use are left out of the built app, but FastAPI lists every route at <C>/openapi.json</C> unless you
                  turn that off.
                </P>
                <P>
                  The Cookbook&apos;s <A href="/cookbook/fastapi-types">Types from your FastAPI backend</A> is a whole app made
                  this way, with its server and tests.
                </P>
      </>
    ),
  },
  uploads: {
    title: "Files and uploads",
    body: () => (
      <>
                <P>
                  New in 0.8.0. A file input gives the files someone picks, <C>on_drop</C> gives the files dropped on an
                  element, <C>preview()</C> shows an image before it goes, and <C>post</C>, <C>put</C>, <C>patch</C> and{" "}
                  <C>delete</C> send files, with progress and a way to cancel.
                </P>
                <CodeBlock
                  lang="python"
                  code={`files, set_files = state([])
upload, uploading, error, answer, progress = post("/api/photos", then=lambda saved: set_files([]))

input(type="file", accept="image/*", multiple=True, on_change=lambda chosen: set_files(files + chosen))
div("Drop photos here", on_drop=lambda dropped: set_files(files + dropped))
[img(src=preview(f), key=f["name"]) for f in files]
button("Upload", disabled=not files or uploading, on_click=lambda: upload({"album": "Holiday", "photos": files}))
button("Cancel", disabled=not uploading, on_click=upload.cancel)
div(style=f"width: {progress}%")`}
                />

                <H3 id="picked">Picked files</H3>
                <P>
                  A file input&apos;s <C>on_change</C> receives a <Strong>list</Strong>, even when only one file can be
                  picked. Each item is a dict:
                </P>
                <Table
                  head={["Key", "Holds"]}
                  rows={[
                    [<C key="a">&quot;name&quot;</C>, <>the file&apos;s name, such as <C key="b">&quot;beach.jpg&quot;</C></>],
                    [<C key="a">&quot;size&quot;</C>, "its size in bytes, an int"],
                    [<C key="a">&quot;type&quot;</C>, <>its MIME type, such as <C key="b">&quot;image/jpeg&quot;</C>, or <C key="c">&quot;&quot;</C> when the browser can&apos;t tell</>],
                  ]}
                />
                <List>
                  <li>
                    The file itself travels with the dict, through state, lists, props and <C>{"{"}**file, ...{"}"}</C>.{" "}
                    <C>str()</C>, <C>keys()</C> and JSON show only the three keys.
                  </li>
                  <li>
                    Two different files with the same name, size and type are not <C>==</C>. The same file is.
                  </li>
                  <li>
                    <C>accept=</C> (<C>&quot;image/*&quot;</C>, <C>&quot;.pdf,.docx&quot;</C>), <C>multiple=</C> and{" "}
                    <C>capture=</C> (<C>&quot;user&quot;</C> or <C>&quot;environment&quot;</C>, a phone&apos;s camera)
                    are attributes of <C>input</C>. <C>accept=</C> shapes the browser&apos;s dialog; it doesn&apos;t stop
                    a drop, so check types in code too.
                  </li>
                  <li>
                    <C>value=</C> on a file input is a compile error: only the person can choose its files.
                  </li>
                </List>

                <H3 id="drop">Dropped files</H3>
                <P>
                  <C>on_drop=lambda dropped: ...</C> works on any element, and receives the files dropped on it, as{" "}
                  <C>on_change</C> does. For every element with <C>on_drop</C>, spidder:
                </P>
                <List>
                  <li>tells the browser the element takes files, so the pointer shows a copy;</li>
                  <li>stops the browser opening the dropped file in place of the app;</li>
                  <li>
                    while any such element is on the page, refuses files dropped anywhere else, which would otherwise open
                    in place of the app;
                  </li>
                  <li>
                    runs that element&apos;s <C>on_dragenter</C> and <C>on_dragleave</C> only when a drag crosses its own
                    edge, not each time it crosses a child&apos;s, so a highlight set by one and cleared by the other
                    doesn&apos;t flicker.
                  </li>
                </List>
                <CodeBlock
                  lang="python"
                  code={`div(
    p("Drop photos here"),
    on_dragenter=lambda: set_over(True),
    on_dragleave=lambda: set_over(False),
    on_drop=lambda dropped: (set_files(files + [f for f in dropped if f["type"].startswith("image/")]), set_over(False)),
    className="border-2 border-dashed " + ("border-blue-500" if over else "border-slate-300"),
)`}
                />

                <H3 id="preview">preview(file)</H3>
                <P>
                  <C>preview(file)</C> is an address an <C>img</C> (or <C>video</C>, or <C>audio</C>) can show a picked file
                  from, before it is sent: <C>img(src=preview(photo))</C>. <C>preview(None)</C> is <C>None</C>. Each place
                  that shows a preview keeps one address while its file stays the same, and frees it when the file changes
                  or that place leaves the page. Anything other than a picked file raises <C>TypeError</C>.
                </P>

                <H3 id="reading">Reading a file: read_text(file)</H3>
                <P>
                  <C>read_text(file)</C> reads a picked file&apos;s text in the browser, as <C>fetch</C> reads a URL. The
                  file is sent nowhere. From 0.19.0.
                </P>
                <CodeBlock
                  lang="python"
                  code={`files, set_files = state([])
text, reading, error = read_text(files[0] if files else None)

input(type="file", accept=".csv", on_change=lambda picked: set_files(picked))
p(f"{len(text.splitlines())} lines") if text else p(error or "Pick a CSV")`}
                />
                <List>
                  <li>
                    It goes in the component&apos;s body and gives three values. Picking another file reads that one.
                  </li>
                  <li>
                    <C>text</C> is <C>None</C> while it reads, for no file, and when the file can&apos;t be read. Bytes that
                    aren&apos;t valid UTF-8 are an error, as in Python.
                  </li>
                  <li>
                    <C>encoding=</C> reads another, with Python&apos;s names: <C>&quot;latin-1&quot;</C>,{" "}
                    <C>&quot;utf-16&quot;</C>, or <C>&quot;utf-8-sig&quot;</C>, which drops the byte-order mark
                    spreadsheet programs put at the start of a CSV (<C>&quot;utf-8&quot;</C> keeps it, as Python&apos;s
                    does).
                  </li>
                </List>

                <H3 id="sending">Sending files</H3>
                <Table
                  head={["Body", "Sent as", "Content-Type"]}
                  rows={[
                    [<C key="a">upload(file)</C>, "the file's bytes, as the whole body", <>the file&apos;s type, or <C key="b">application/octet-stream</C></>],
                    [<>a dict holding a file, or a list of files</>, "a multipart form", <C key="a">multipart/form-data</C>],
                    [<>a dict with no file</>, "JSON, as before", <C key="a">application/json</C>],
                  ]}
                />
                <P>In a multipart form:</P>
                <List>
                  <li>a file goes as a file, with its name;</li>
                  <li>
                    a list goes as its key once per item, so <C>{"{"}&quot;photos&quot;: files{"}"}</C> sends a{" "}
                    <C>photos</C> field per file;
                  </li>
                  <li>
                    any other value goes as text, as Python&apos;s <C>str()</C> writes it: <C>True</C>, <C>3.5</C>, and{" "}
                    <C>None</C> as <C>&quot;None&quot;</C>.
                  </li>
                </List>
                <P>
                  This is what FastAPI&apos;s <C>UploadFile</C> and <C>Form()</C>, Flask&apos;s <C>request.files</C> and{" "}
                  <C>request.form</C>, and Django&apos;s <C>request.FILES</C> and <C>request.POST</C> read. A{" "}
                  <C>Content-Type</C> you pass in <C>headers=</C> is used for a file sent on its own.
                </P>

                <H3 id="progress">Progress</H3>
                <P>
                  Unpack a fifth name to have it: <C>upload, uploading, error, answer, progress = post(url)</C>.{" "}
                  <C>progress</C> is a whole number from 0 to 100, for how much of the body has gone. It is 0 before an
                  upload and after a cancel, 100 once the server has answered, and stays where it got to if the request
                  fails.
                </P>
                <P>
                  <C>fetch</C> can&apos;t report upload progress, so a request whose progress is read is sent with{" "}
                  <C>XMLHttpRequest</C>. The answer, <C>error</C> and <C>then=</C> behave the same. Requests without a fifth
                  name still use <C>fetch</C>. <C>fetch(url)</C> itself has no progress: it gives three or four names.
                </P>
                <Callout kind="tip" title="Seeing it move">
                  On your own machine an upload reaches 100 almost at once. Throttle the network in the browser&apos;s
                  DevTools, such as &quot;Slow 4G&quot;, to watch it.
                </Callout>

                <H3 id="cancel">Cancelling</H3>
                <P>
                  The function <C>post</C>, <C>put</C>, <C>patch</C> or <C>delete</C> gives has a <C>cancel</C> method:{" "}
                  <C>on_click=upload.cancel</C>, or <C>upload.cancel()</C> in a handler. It stops that
                  function&apos;s request if one is out: <C>uploading</C> goes back to <C>False</C> and <C>progress</C> to 0,
                  <C>error</C> stays <C>None</C>, <C>then=</C> doesn&apos;t run, and a late answer is ignored. With nothing
                  out it does nothing.
                </P>
                <P>
                  A component&apos;s callback prop takes it too, from 0.23.0:{" "}
                  <C>Button(&quot;Cancel&quot;, on_click=upload.cancel)</C>. Leaving the page cancels a request too, as
                  before.
                </P>

                <H3 id="pickers">The file pickers</H3>
                <P>
                  <C>spidder.ui</C> has <A href="/components/file-picker">FilePicker</A> for one file and{" "}
                  <A href="/components/multi-file-picker">MultiFilePicker</A> for several, with previews, type and size
                  checks that also apply to dropped files, <C>max_files</C>, and an upload bar, and{" "}
                  <A href="/components/file-thumbnail">FileThumbnail</A> for a file&apos;s picture anywhere else. New in
                  0.8.1, from spidder-ui 0.3.1.
                </P>
                <CodeBlock
                  lang="python"
                  code={`from spidder.ui import FilePicker, MultiFilePicker

FilePicker(photo, set_photo, label="Profile photo", accept="image/*", max_size=2_000_000,
           uploading=uploading, progress=progress)
MultiFilePicker(files, set_files, label="Attachments", max_files=5)`}
                />
                <P>
                  The code that builds forms, measures progress, makes previews and takes drops ships only in apps that use
                  it. The tutorial&apos;s <A href="/docs/learn/uploads">Files and uploads</A> chapter builds a profile photo
                  upload and a photo uploader you can drop onto, running live against a stand-in server.
                </P>
      </>
    ),
  },
  "server-tables": {
    title: "Tables from your server",
    body: () => (
      <>
                <P>
                  A pandas DataFrame with a million rows can&apos;t go to the browser, and doesn&apos;t need to: nobody reads
                  more than a page. Your server keeps the rows and answers for one page at a time, sorted and searched.{" "}
                  <C>table_route</C> is the server&apos;s half, and spidder.ui&apos;s{" "}
                  <A href="/components/data-table">DataTable</A> is the browser&apos;s. New in 0.23.1.
                </P>
                <CodeBlock
                  lang="python"
                  title="server.py"
                  code={`import pandas as pd
from fastapi import FastAPI
from spidder.server import table_route

app = FastAPI()
df = pd.read_csv("sales.csv", parse_dates=["date"])

table_route(app, "/api/sales", df, columns=["order", "date", "customer", "total"])`}
                />
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component
from spidder.ui import DataTable


@component
def App():
    return DataTable("/api/sales", label="Sales", search=True, download=True)`}
                />
                <P>
                  That is the whole table: a page at a time, sorted by clicking a header, with a search box and a Download
                  button. The server says which columns there are and what type each is, so numbers go to the right and
                  dates read as dates. A list of dicts works in place of the DataFrame, with no pandas installed.
                </P>
                <P>
                  For rows the app already has, use <A href="/components/table">Table</A> instead. It is smaller, and needs
                  no server.
                </P>

                <H3 id="login">A whole app, with a login</H3>
                <Callout kind="warning" title="Anyone who can open the address gets the data">
                  <P>
                    <C>/api/sales</C> is an ordinary address: hiding the table in your app hides nothing. Give{" "}
                    <C>table_route</C> your login check, as you would any other route.
                  </P>
                </Callout>
                <P>
                  Here the server asks for a token, and the app sends it with <C>headers=</C>. Without a good one, the
                  server answers 401 and the table says &quot;You need to sign in to see this.&quot;
                </P>
                <CodeBlock
                  lang="python"
                  title="server.py"
                  code={`import pandas as pd
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.staticfiles import StaticFiles
from spidder.server import table_route

app = FastAPI()
df = pd.read_csv("sales.csv", parse_dates=["date"])

SESSIONS = {"demo-token": "ada"}  # yours come from your login


def signed_in(authorization: str = Header("")) -> str:
    user = SESSIONS.get(authorization.removeprefix("Bearer "))
    if user is None:
        raise HTTPException(401, "Sign in first.")
    return user


table_route(
    app,
    "/api/sales",
    df,
    columns=["order", "date", "customer", "total"],
    dependencies=[Depends(signed_in)],
)

# The built app, last, so it doesn't answer for /api.
app.mount("/", StaticFiles(directory="dist", html=True))`}
                />
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, div, h1
from spidder.ui import DataTable


@component
def Sales(token: str):
    return div(
        h1("Sales", className="text-xl font-semibold"),
        DataTable(
            "/api/sales",
            label="Sales",
            headers={"Authorization": f"Bearer {token}"},
            search=True,
            download=True,
            columns=[{"key": "total", "format": lambda value: f"\${value:,.2f}"}],
        ),
        className="mx-auto flex max-w-4xl flex-col gap-4 p-8",
    )


@component
def App():
    return Sales(token="demo-token")`}
                />
                <P>
                  <C>table_route</C> passes <C>dependencies=</C> to FastAPI, which runs the check before each page and each
                  download. If your login keeps a cookie rather than a token, the browser sends it by itself and the app
                  needs no <C>headers=</C>.
                </P>
                <P>To work on it, run the server, and the app beside it:</P>
                <CodeBlock lang="bash" code={`uvicorn server:app --reload --port 8001`} />
                <CodeBlock lang="bash" code={`spidder dev app.py --api http://127.0.0.1:8001`} />
                <P>
                  To put it online, <C>spidder build app.py</C> writes <C>dist/</C>, which the last line of{" "}
                  <C>server.py</C> serves from the same address as the data.
                </P>

                <H3 id="columns">What leaves the server</H3>
                <P>
                  Only the columns you list. The sales above have a <C>cost</C> column too; it isn&apos;t listed, so it is
                  never sent, the search doesn&apos;t look in it, and sorting or filtering by it is refused, as for a column that
                  doesn&apos;t exist.
                </P>
                <Callout kind="warning" title={'columns="all" is for a prototype'}>
                  <P>
                    It sends every column, and one added to the data later is public the same day, without anyone deciding
                    so. List the columns before anyone else can open the app.
                  </P>
                </Callout>
                <P>
                  <C>columns=</C> on <C>DataTable</C> is another thing: it changes how some of them look, by their{" "}
                  <C>key</C>, and leaves the rest as they are.
                </P>
                <CodeBlock
                  lang="python"
                  code={`DataTable(
    "/api/sales",
    label="Sales",
    columns=[
        {"key": "total", "label": "Total (USD)", "format": lambda value: f"\${value:,.2f}"},
        {"key": "status", "badge": {"Paid": "green", "Open": "amber"}},
    ],
)`}
                />

                <H3 id="filters">Filters</H3>
                <P>
                  Give a column a <C>filter</C>, and a Filters button above the rows opens a panel to narrow them by it. New in
                  0.23.2.
                </P>
                <CodeBlock
                  lang="python"
                  code={`DataTable(
    "/api/sales",
    label="Sales",
    columns=[
        {"key": "status", "filter": ["Open", "Paid", None]},
        {"key": "total", "filter": True},
        {"key": "date", "filter": True},
    ],
)`}
                />
                <List>
                  <li>
                    <Strong>A list</Strong> is the choices to turn on and off. <C>None</C> in it is a missing value.
                  </li>
                  <li>
                    <Strong>
                      <C>True</C>
                    </Strong>{" "}
                    gives a from and a to for numbers and dates, and Yes and No for a true-or-false column.
                  </li>
                </List>
                <P>
                  The server does the filtering, over every row and not only the page, and <C>table_route</C> needs nothing
                  added for it. The Download button saves the rows that the filters leave.
                </P>

                <H3 id="totals">Totals</H3>
                <P>
                  Name the number columns to add up in <C>totals=</C>, on the server. <C>DataTable</C> then shows a row of
                  them under the others, with nothing to turn on in the app. New in 0.23.2.
                </P>
                <CodeBlock
                  lang="python"
                  title="server.py"
                  code={`table_route(
    app,
    "/api/sales",
    df,
    columns=["order", "date", "customer", "total"],
    totals=["total"],
)`}
                />
                <P>
                  A total is over every row that matches the search and the filters, not only the page, and it uses its
                  column&apos;s <C>format</C>. Prices add up to the cent, and a missing value is skipped. A column has to be in{" "}
                  <C>columns=</C> to be added up, so a total can&apos;t give away one you keep private.
                </P>

                <H3 id="charts">Small charts</H3>
                <P>
                  Give a column a <C>chart</C>, and each row draws its own, beside the numbers it explains. New in 0.23.3.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()

DataTable(
    "/api/customers",
    label="Customers",
    columns=[
        {
            "key": "sales",
            "chart": "line",
            "points": MONTHS,
            "format": lambda value: f"\${value:,.0f}",
        },
        {"key": "share", "chart": "progress", "label": "Share of sales"},
    ],
)`}
                />
                <List>
                  <li>
                    <Strong>
                      <C>&quot;line&quot;</C>
                    </Strong>{" "}
                    and{" "}
                    <Strong>
                      <C>&quot;bars&quot;</C>
                    </Strong>{" "}
                    draw a list of numbers that the row holds, from zero. Bars below zero are red.
                  </li>
                  <li>
                    <Strong>
                      <C>&quot;progress&quot;</C>
                    </Strong>{" "}
                    draws one number out of 100, or out of the column&apos;s <C>max</C>.
                  </li>
                </List>
                <P>
                  Hovering or tapping a line or bars shows the value there, named by <C>points</C> and written by{" "}
                  <C>format</C>. On the server, make the lists before the route reads them. This gives each customer twelve
                  numbers, one for each month:
                </P>
                <CodeBlock
                  lang="python"
                  title="server.py"
                  code={`# A column for each month, so a month without sales is a gap in the line.
months = (
    df.groupby(["customer", df["date"].dt.month])["total"].sum()
    .unstack()
    .reindex(columns=range(1, 13))
)
customers = months.apply(list, axis=1).reset_index(name="sales")
customers["share"] = (months.sum(axis=1) / df["total"].sum() * 100).to_numpy()

table_route(
    app,
    "/api/customers",
    customers,
    columns=["customer", "sales", "share"],
)`}
                />
                <P>
                  Each list goes with its row, so keep it to what a small chart can show: twelve months, not every reading.
                  A column of lists can&apos;t be sorted or filtered, so put a number beside it to sort by. For a{" "}
                  <C>Table</C>, whose rows are in the app, <A href="/components/chart-cell">ChartCell</A> draws the same.
                </P>

                <H3 id="hide">Hiding columns</H3>
                <P>
                  <C>hide_columns=True</C> puts a Columns button above the rows, for each person to show only the columns
                  they need. A column with <C>&quot;hidden&quot;: True</C> starts hidden. New in 0.23.7.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`DataTable("/api/sales", label="Sales", search=True, hide_columns=True, columns=[
    {"key": "customer", "hidden": True},
])`}
                />
                <List>
                  <li>
                    <Strong>It is instant.</Strong> Showing or hiding a column asks the server for nothing, unless a search is
                    on.
                  </li>
                  <li>
                    <Strong>A search skips the hidden columns</Strong>, so it finds no row for a reason nobody sees.
                  </li>
                  <li>
                    <Strong>The downloaded file</Strong> leaves them out.
                  </li>
                  <li>
                    <Strong>A filter on a hidden column</Strong> goes on, and the Filters button counts it.
                  </li>
                  <li>
                    <Strong>The last column</Strong> can&apos;t be hidden.
                  </li>
                </List>
                <P>
                  Without <C>hide_columns</C>, a column with <C>&quot;hidden&quot;: True</C> never shows, but your own{" "}
                  <C>cell</C> can use its value, such as a customer&apos;s id for a link.
                </P>
                <Callout kind="warning" title="Hidden is not private">
                  <P>
                    The browser still gets the values of a hidden column. For what someone must not see, leave the column out
                    of <C>table_route</C>&apos;s <C>columns</C>.
                  </P>
                </Callout>

                <H3 id="link">The view in the link</H3>
                <P>
                  <C>link=True</C> keeps what the table is showing in the page&apos;s link: the sorting, the search, the
                  filters, the hidden columns and the page. New in 0.23.5.
                </P>
                <CodeBlock
                  lang="python"
                  code={`DataTable("/api/sales", label="Sales", search=True, link=True)
# /sales?status=Open,Paid&total=500..&sort=total&dir=desc&page=2`}
                />
                <List>
                  <li>
                    <Strong>Refresh</Strong> shows the same rows again.
                  </li>
                  <li>
                    <Strong>Back</Strong> undoes one change at a time. More typing in the same box is one change, and so are
                    more columns shown or hidden.
                  </li>
                  <li>
                    <Strong>A copied link</Strong> opens the same view for a teammate. The server still decides who may see
                    the rows.
                  </li>
                </List>
                <P>
                  You can write such a link yourself: <C>{'a("Open sales", href="/sales?status=Open")'}</C>. A range has two
                  dots, <C>500..</C> or <C>..20</C> or <C>2026-01-01..2026-01-31</C>, and a missing value is <C>none</C>.
                </P>
                <P>
                  Anything else in the link stays. For two tables on one page, give one a name:{" "}
                  <C>link=&quot;orders&quot;</C> writes <C>orders.sort=total</C>. Anyone can change a link, so what makes no
                  sense in one is left out. If the server refuses the rest, the table says why, with a button to start over.
                </P>
                <P>
                  The words someone searches for are in the link too, and so in the browser&apos;s history. Leave{" "}
                  <C>link</C> off where they should stay private.
                </P>

                <H3 id="with-charts">Charts and a table together</H3>
                <P>
                  <A href="/components/data-chart">DataChart</A> draws bars for the address a table has. Pressing a bar shows
                  its rows in the table, and the bars follow the table&apos;s search and filters. New in 0.23.8.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`DataChart("/api/sales", x="date", by="month", y="total", prefix="$")
DataChart("/api/sales", x="customer", y="total", most=10, horizontal=True)

DataTable("/api/sales", label="Sales", search=True, link=True, columns=[
    {"key": "date", "filter": True},
    {"key": "customer", "filter": "chart"},
])`}
                />
                <P>
                  <C>x</C> is the column whose values are the bars, and <C>y</C> the numbers to add up; without <C>y</C> it
                  counts the rows. Your <C>table_route</C> stays as it is: it adds up the bars over every row that matches, so
                  the browser gets only the sums. Only the columns you list there can be asked for.
                </P>
                <P>Two things make them work together:</P>
                <List>
                  <li>
                    <Strong>
                      The table has <C>link=True</C>
                    </Strong>
                    , since what is picked is a filter in the page&apos;s link. So the back button, a refresh and a copied
                    link keep it. A table with a name there, <C>link=&quot;sales&quot;</C>, needs the same <C>link</C> on its
                    charts.
                  </li>
                  <li>
                    <Strong>
                      The column has a <C>&quot;filter&quot;</C>
                    </Strong>
                    : its list of choices, or <C>True</C> for dates and numbers. For a text column with too many values to
                    list, such as a customer, <C>&quot;filter&quot;: &quot;chart&quot;</C> lets a chart set it, and puts
                    nothing in the Filters panel.
                  </li>
                </List>
                <P>
                  The bars load again when the chart&apos;s address changes. So when one of the table&apos;s{" "}
                  <A href="#pick">actions</A> changes the rows, count that in the address. The server passes over the word:
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`changes, set_changes = state(0)

DataChart(f"/api/sales?changes={changes}", x="status")
DataTable("/api/sales", link=True, pick="order", on_act=lambda rows: set_changes(changes + 1), actions={
    "Mark as paid": "/api/sales/paid",
}, columns=[{"key": "status", "filter": ["Open", "Paid"]}])`}
                />
                <P>
                  For numbers your app already has, <A href="/components/bar-chart">BarChart</A> takes <C>on_pick</C>, and its
                  bars can be pressed too.
                </P>

                <H3 id="pick">Picking rows</H3>
                <P>
                  <C>pick</C> puts a box to tick in each row, and <C>actions</C> the buttons for the picked rows, each with
                  the address it calls. New in 0.23.6.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`DataTable("/api/sales", label="Sales", pick="order", actions={
    "Mark as paid": "/api/sales/paid",
    "Delete": {"url": "/api/sales/delete", "confirm": "Delete these orders?"},
})`}
                />
                <P>
                  <C>pick</C> is the column that tells the rows apart, such as an order&apos;s number. One click sends its
                  values for every picked row, as a list, to a route of yours:
                </P>
                <CodeBlock
                  lang="python"
                  title="server.py"
                  code={`# A function, so that the table gets the rows as they are now.
table_route(app, "/api/sales", lambda: df, columns=["order", "status", "total"])


@app.post("/api/sales/paid", dependencies=[Depends(signed_in)])
def paid(picked: list[int]):
    df.loc[df["order"].isin(picked), "status"] = "Paid"`}
                />
                <Callout kind="warning" title="The route decides who may do it">
                  <P>
                    The boxes and buttons are only in the browser. Give the route your login check, and check there that this
                    person may change these rows, as you would for any other.
                  </P>
                </Callout>
                <P>
                  After an action the table loads its rows again, with none picked, and says &quot;Mark as paid: done for 2
                  rows&quot;. In these cases it does something else:
                </P>
                <List>
                  <li>
                    <Strong>Your route returns a text</Strong>, such as{" "}
                    <C>return &quot;2 sent, 1 has no email&quot;</C>: the table shows that instead.
                  </li>
                  <li>
                    <Strong>Your route refuses</Strong>, with{" "}
                    <C>raise HTTPException(409, &quot;S-3 is already paid&quot;)</C>: the table shows why, and the rows stay
                    picked.
                  </li>
                  <li>
                    <Strong>
                      The action has a <C>confirm</C>
                    </Strong>
                    : it asks that first, with Cancel ready to press.
                  </li>
                </List>
                <P>
                  Rows stay picked on the other pages and through a search or a filter, and the table says how many
                  aren&apos;t on this page. The box in the header picks the whole page. Then &quot;Pick all 312&quot; picks
                  every row that matches, up to 10,000: change that with <C>table_route(..., pick_all=500)</C>, or turn it
                  off with <C>pick_all=0</C>.
                </P>
                <P>
                  The server checks that the column has a different value in every row. If two orders had the same number,
                  marking one as paid would mark both, so the table says so and shows no rows.
                </P>
                <P>
                  To do something else with the picked rows, <C>on_pick</C> is given the list each time someone picks:{" "}
                  <C>{'DataTable("/api/sales", pick="order", on_pick=set_picked)'}</C>.
                </P>

                <H3 id="values">Dates, times and missing values</H3>
                <List>
                  <li>
                    <Strong>A date</Strong> shows as &quot;24 Dec 2026&quot;.
                  </li>
                  <li>
                    <Strong>A time</Strong> shows as your server sent it, with its offset if it has one: &quot;24 Dec 2026,
                    18:00 +05:30&quot;. It is not moved to the visitor&apos;s time zone, so two people looking at one row
                    read the same time. To show another zone, convert the column on the server.
                  </li>
                  <li>
                    <Strong>A missing value</Strong> (<C>None</C>, <C>NaN</C>, <C>NaT</C>) shows as &quot;–&quot;, and sorts
                    last in both directions. A <C>format</C> isn&apos;t called for it.
                  </li>
                </List>

                <H3 id="changes">Data that changes, or differs for each person</H3>
                <P>
                  A DataFrame is read once, when the server starts. For anything else, pass a function: it is called for
                  each request, and takes what a FastAPI dependency can, such as the person who is signed in.
                </P>
                <CodeBlock
                  lang="python"
                  code={`def my_sales(user: str = Depends(signed_in)):
    return pd.read_sql("SELECT * FROM sales WHERE seller = %s ORDER BY id", database, params=[user])


table_route(app, "/api/my-sales", my_sales, columns=["order", "date", "total"])`}
                />
                <P>
                  It must give its rows in the same order every time, so a database query needs an <C>ORDER BY</C>. Without
                  one, a row can be on two pages, or on none.
                </P>

                <H3 id="address">What the table asks</H3>
                <P>
                  <C>DataTable</C> writes these for you. They are here for a test, or for a page of your own that asks the
                  same route:
                </P>
                <Table
                  head={["In the address", "Means"]}
                  rows={[
                    [<C key="a">page=2&amp;size=50</C>, <>The second fifty rows. A page past the end gives the last one. <C key="b">max_size=</C> on the route caps <C key="c">size</C>, at 500 unless you change it.</>],
                    [<C key="a">sort=total&amp;dir=desc</C>, <>Largest first; <C key="b">dir=asc</C>, or none, is smallest first.</>],
                    [<C key="a">search=ada</C>, "Rows with these letters in any text column, in any case. It doesn't look in numbers or dates."],
                    [<C key="a">{'filters={"status": ["Open", null]}'}</C>, <>Rows with any of these values, where <C key="b">null</C> is a missing one. For numbers and dates, <C key="c">{'{"total": {"min": 10, "max": 50}}'}</C>.</>],
                    [<C key="a">hide=email,phone</C>, <>The columns people have <A key="b" href="#hide">hidden</A>. A search skips them, and a file leaves them out. The rows still have them.</>],
                    [<C key="a">format=csv</C>, <>Every matching row as a file, not a page: the first 100,000 at most, or <C key="b">download=5000</C> on the route, or none with <C key="c">download=0</C>.</>],
                    [<C key="a">format=chart&amp;x=status&amp;y=total</C>, <>The bars of a <A key="b" href="#with-charts">chart</A>: the total of each status, or how many rows without <C key="c">y</C>. <C key="d">by=month</C> puts dates together, <C key="e">size=10</C> is how many bars, and <C key="f">view=</C> is what the table&apos;s link says.</>],
                    [<C key="a">pick=order</C>, <>The column that tells the rows apart, for <A key="b" href="#pick">picking rows</A>. The route checks that it does.</>],
                    [<C key="a">format=keys&amp;pick=order</C>, <>That column&apos;s value in every matching row, for &quot;Pick all&quot;: 10,000 at most, or <C key="b">pick_all=500</C> on the route.</>],
                  ]}
                />
                <P>
                  A request the route can&apos;t serve, such as a column that isn&apos;t listed, gets a 422 that says why, and
                  the table shows that.
                </P>

                <H3 id="frameworks">Without FastAPI</H3>
                <P>
                  <C>table_page</C> gives the same answer as a dict, for a route of your own in any framework,{" "}
                  <C>table_csv</C> gives the file, <C>table_keys</C> the values for &quot;Pick all&quot;, and{" "}
                  <C>table_chart</C> the bars of a <C>DataChart</C>. A request they can&apos;t serve raises{" "}
                  <C>TableError</C>, whose text says why:
                </P>
                <CodeBlock
                  lang="python"
                  title="Flask"
                  code={`from flask import Flask, request
from spidder.server import TableError, table_page

app = Flask(__name__)


@app.get("/api/sales")
def sales():
    try:
        return table_page(df, request.args, columns=["order", "total"])
    except TableError as error:
        return {"detail": str(error)}, 422`}
                />

                <H3 id="testing">Testing it</H3>
                <P>
                  <C>mock_fetch</C> stands in for the server, so the tests need neither it nor pandas. Give it one page, in
                  the shape the route answers with, and look at what the table asked for:
                </P>
                <CodeBlock
                  lang="python"
                  title="test_app.py"
                  code={`from spidder.testing import click, mock_fetch, render

from app import Sales

COLUMNS = [
    {"key": "customer", "label": "Customer", "type": "text"},
    {"key": "total", "label": "Total", "type": "number"},
]


def page(rows: list, total: int) -> dict:
    return {"rows": rows, "total": total, "page": 1, "size": 50, "columns": COLUMNS}


def test_shows_the_sales():
    sales = mock_fetch("/api/sales", json=page([{"customer": "Ada", "total": 97.02}], total=120))
    screen = render(Sales(token="abc"))
    assert screen.find(role="cell", name="$97.02")
    assert sales.requests[0].headers["Authorization"] == "Bearer abc"


def test_sorting_asks_the_server():
    mock_fetch("/api/sales", json=page([{"customer": "Ada", "total": 97.02}], total=120))
    screen = render(Sales(token="abc"))
    sorted_by_total = mock_fetch("/api/sales", json=page([{"customer": "Bo", "total": 5}], total=120))
    click(screen.find(role="button", name="Total"))
    assert "sort=total" in sorted_by_total.requests[0].url
    assert screen.find(role="cell", name="$5.00")


def test_says_when_you_are_signed_out():
    mock_fetch("/api/sales", status=401)
    screen = render(Sales(token=""))
    assert "You need to sign in" in screen.find(role="alert").text`}
                />
                <P>
                  A mock for <C>/api/sales</C> answers whatever comes after the <C>?</C>, so one does for every page and
                  sort. With a query, <C>/api/sales?size=50&amp;page=2</C>, it answers only for that. The{" "}
                  <A href="/docs/testing#server">testing docs</A> have the rest.
                </P>

                <H3 id="prerendered">In a pre-rendered page</H3>
                <P>
                  <C>spidder build</C> writes each page&apos;s HTML ahead of time, on your machine, with no server to ask. So
                  the rows are never in that HTML: no customer&apos;s name ends up in a file anyone can open, and a search
                  engine doesn&apos;t see them. A page with a <C>DataTable</C> on it has no HTML of its own for now, and is
                  drawn when the app loads. Its title is still in the page, and its description if you gave it one.
                </P>
      </>
    ),
  },
  imports: {
    title: "Multiple files",
    body: () => (
      <>
                <P>
                  Components can live in other files. Import them with ordinary Python, and give <C>spidder</C> only the{" "}
                  <Strong>entry file</Strong>: it follows the imports itself, compiles each file once, and compiles
                  dependencies first.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, state, div

from ui import Button, Card              # ui.py, beside app.py
from widgets.stat import Stat           # widgets/stat.py`}
                />
                <H3>How files are found</H3>
                <P>As Python finds modules, starting from the entry file&apos;s folder:</P>
                <Table
                  head={["Import line", "File"]}
                  rows={[
                    [<C key="a">from ui import Badge</C>, <><C key="b">ui.py</C> beside the entry file</>],
                    [<C key="a">from widgets.stat import Stat</C>, <C key="b">widgets/stat.py</C>],
                    [<C key="a">from .ui import Badge</C>, <><C key="b">ui.py</C> beside the importing file</>],
                    [<C key="a">from ..ui import Badge</C>, <><C key="b">ui.py</C> one folder up from the importing file</>],
                    [<C key="a">from ui import Badge as Label</C>, <>the same component, called <C key="b">Label</C> here</>],
                  ]}
                />
                <P>
                  A module that isn&apos;t a file in the project, such as <C>typing</C> or <C>spidder</C>, is left alone.
                </P>
                <H3 id="paths">Files from a folder outside the app</H3>
                <P>
                  To share components between apps, name the shared folder under <C>[tool.spidder]</C> in the app&apos;s{" "}
                  <C>pyproject.toml</C>, as a path from that file&apos;s folder. From 0.16.0.
                </P>
                <CodeBlock
                  lang="bash"
                  title="pyproject.toml"
                  code={`[tool.spidder]
paths = ["../shared"]`}
                />
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from cards import Card                 # ../shared/cards.py
from ..shared.cards import Card        # the same file, relative`}
                />
                <P>
                  The app&apos;s own folder is searched first, then each path in order. A shared file builds like any
                  other: into the bundle with <C>spidder build</C>, and to <C>_paths/shared/cards.js</C> with{" "}
                  <C>spidder dev</C>, whose source map names the Python file where it is on disk, so a breakpoint in it
                  stops there in VS Code. An import from outside the app&apos;s folder that no path names is an error that
                  says what to add. <C>spidder check</C> on a shared file checks it on its own, from its own folder;
                  checking the app checks it with the app. In VS Code, a shared file&apos;s problems show when it is
                  saved, not yet as you type.
                </P>
                <H3>Checked across files</H3>
                <P>
                  Each file is checked against the real signatures of what it imports, so an unknown prop, a missing prop,
                  a wrong type or a callback&apos;s arity is caught at the call, exactly as in one file. Also reported: a
                  name the imported file doesn&apos;t define (with the names it does), circular imports (with the chain,
                  such as <C>a.py → b.py → a.py</C>), and an import that clashes with a local component.
                </P>
                <H3>What a build writes</H3>
                <P>
                  A development build writes one module per file, in the same folders, with real <C>import</C> lines, so
                  developer tools show each file separately. <C>spidder dev</C> reloads when any of the files is saved,
                  and <C>spidder explain</C> follows prop wires into components from other files.
                </P>
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["Components, constants and helpers cross files", <><C key="a">from lib.money import money, TAX</C> works like a component import.</>],
                    ["A folder can be a package", <><C key="a">from widgets import Stat</C> reads <C key="b">widgets/__init__.py</C>, which can import it from <C key="c">widgets/stat.py</C>: a name can pass through any number of files. From 0.19.0.</>],
                    ["Imports name what they take", <><C key="a">import widgets</C>, <C key="b">from widgets import stat</C> (a module) and <C key="c">from . import stat</C> are errors that name the import to write, such as <C key="d">from widgets.stat import Stat</C>.</>],
                    ["Other folders are named", <>An import from above the entry file&apos;s folder needs that folder in <C key="a">paths</C> (above).</>],
                    ["Compile through the entry file", <>A file in a subfolder that imports <C key="a">from ui</C> can&apos;t be compiled or explained on its own: from its folder, <C key="b">ui</C> isn&apos;t found.</>],
                  ]}
                />
                <P>
                  The tutorial&apos;s <A href="/docs/learn/files">Splitting an app into files</A> chapter walks through a
                  three-file app.
                </P>
      </>
    ),
  },
  "shared-state": {
    title: "Shared state",
    body: () => (
      <>
                <P>
                  <C>state()</C> at the top of a file is one value the whole app shares: a logged-in user, a cart, a
                  theme. Any component, in any file, imports it, shows it and sets it, with no props passed through the
                  layers between them. From 0.9.0.
                </P>
                <CodeBlock
                  lang="python"
                  title="store.py"
                  code={`from spidder import state

cart, set_cart = state([])`}
                />
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from store import cart, set_cart


@component
def Badge():                                 # in the header
    return span(f"{len(cart)} in cart")


@component
def AddButton(item: str):                    # on a product page
    return button("Add", on_click=lambda: set_cart(cart + [item]))`}
                />
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["One value for the app", "It is made once, when the app starts, and every component that imports it sees the same value, in any file and on any page."],
                    ["Only what shows it is written", "Setting it updates the places that show it, and nothing else, as a component's own state does."],
                    ["It outlives pages", <>It keeps its value while a <A key="a" href="/docs/pages">Router</A> changes page and components come and go. A reload starts it again, unless it is a <A key="b" href="/docs/saved-state">saved_state()</A>.</>],
                    ["A local name hides it", <>A component&apos;s own <C key="a">state()</C> or prop with the same name is its own, as a local name is in Python.</>],
                    ["Only components read or set it", <>A helper can&apos;t, since a helper call has no wires of its own: pass the value in, <C key="a">total(cart)</C>, and set it in the component&apos;s handler. It is a compile error that says so.</>],
                    [<C key="x">spidder explain</C>, <>Lists it as <C key="a">cart  shared state</C> under each component that reads it, with what it writes.</>],
                  ]}
                />
      </>
    ),
  },
  "saved-state": {
    title: "Saved state",
    body: () => (
      <>
                <P>
                  <C>state()</C> starts again each time the page is opened. <C>saved_state()</C> works the same way, and
                  the browser keeps its value: it is still there after a reload, or next week. Use it for a name typed
                  once, a chosen view, a half-written message or a cart. From 0.24.7.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, div, input, p, saved_state


@component
def Greeting():
    name, set_name = saved_state("name", "")
    return div(
        input(value=name, on_input=set_name, aria_label="Your name"),
        p(f"Welcome back, {name}") if name else p("What is your name?"),
    )`}
                />
                <P>
                  <C>&quot;name&quot;</C> is what the browser keeps it under, and <C>&quot;&quot;</C> is the value on a
                  first visit. The setter shows the new value and keeps it, in one step. At the top of a file it is{" "}
                  <A href="/docs/shared-state">shared state</A> that is kept:{" "}
                  <C>cart, set_cart = saved_state(&quot;cart&quot;, [])</C>.
                </P>
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    ["One name is one value", "Every component that asks for a name shares its value, and the app's other open tabs follow a change at once."],
                    ["The name is written out", <>In quotes, not made from data: <C key="a">{'saved_state(f"note-{id}", "")'}</C> is a compile error. For a value per item, keep one dict (below).</>],
                    ["It keeps plain data", <>Text, numbers, booleans, <C key="a">None</C>, and lists and dicts of them, with text as the dicts&apos; keys. A set, a tuple, a date or a record is an error that says so.</>],
                    ["It belongs to the app", <>Values are kept under the <C key="a">name</C> in <C key="b">[project]</C> in pyproject.toml, or the page&apos;s title without one, so two apps on <C key="c">localhost:8000</C> don&apos;t mix. Change that name and visitors start afresh.</>],
                    ["The app works without it", "Where the browser keeps nothing, or has no room, the value lasts until the page closes, and the console says so once."],
                  ]}
                />
                <H3 id="saved-items">A value for each item</H3>
                <P>
                  Rows that each asked for <C>&quot;done&quot;</C> would share one value. Keep one dict for all of them,
                  with each item&apos;s id, as text, for its key:
                </P>
                <CodeBlock
                  lang="python"
                  code={`TASKS = [{"id": "milk", "text": "Buy milk"}, {"id": "bins", "text": "Put the bins out"}]


@component
def Tasks():
    done, set_done = saved_state("done", {})
    return ul([
        li(
            label(
                input(
                    type="checkbox",
                    checked=done.get(task["id"], False),
                    on_change=lambda on: set_done({**done, task["id"]: on}),
                ),
                task["text"],
            ),
            key=task["id"],
        )
        for task in TASKS
    ])`}
                />
                <H3 id="saved-changes">When your app changes</H3>
                <P>
                  Visitors come back with what an older version kept, so what was kept wins over the starting value, even
                  after you edit the starting value in your code.
                </P>
                <List>
                  <li>
                    A kept value of <Strong>another kind</Strong>, such as text where the app now starts with a list, is
                    ignored, and the app starts with its own.
                  </li>
                  <li>
                    What is <Strong>inside</Strong> a list or dict is not checked. When you change its shape, change the
                    name too, to <C>&quot;cart-2&quot;</C>, or check what comes back, as{" "}
                    <A href="/cookbook/remember-settings">Remember settings across visits</A> does.
                  </li>
                </List>
                <H3 id="saved-limits">What it is not for</H3>
                <List>
                  <li>
                    <Strong>Secrets.</Strong> Anyone who uses the browser can read it, and so can every script on the page.
                    Don&apos;t keep a password or a sign-in token in it.
                  </li>
                  <li>
                    <Strong>The only copy of anything.</Strong> It is one browser on one device. The visitor can clear it,
                    and a private window forgets it when it closes. What must last belongs on a server:{" "}
                    <A href="/docs/sending">Sending data</A>.
                  </li>
                  <li>
                    <Strong>The first moment of a page made ahead.</Strong> A page whose HTML <C>spidder build</C> wrote
                    shows the starting value until the app runs, since the build can&apos;t know the visitor&apos;s.
                  </li>
                </List>
                <H3 id="saved-tests">In tests</H3>
                <P>
                  Each test starts with nothing kept. To test that something is remembered, render the component twice in
                  one test:
                </P>
                <CodeBlock
                  lang="python"
                  title="test_app.py"
                  code={`from spidder.testing import fill, render

from app import Greeting


def test_the_name_is_remembered():
    fill(render(Greeting()).find(label="Your name"), "Ada")
    assert render(Greeting()).has(text="Welcome back, Ada")`}
                />
      </>
    ),
  },
  javascript: {
    title: "Calling JavaScript",
    body: () => (
      <>
                <P>
                  You write the app in Python, and most apps need nothing else. But a browser runs only JavaScript, and
                  much of what apps use exists only as JavaScript: charts, maps, payment forms, editors, and browser
                  features spidder does not wrap yet. <C>@js</C> is the way to them, as C extensions are for Python
                  itself. From 0.9.0.
                </P>
                <CodeBlock
                  lang="python"
                  code={`from spidder import js


@js("./chart.js", name="drawChart")         # a file beside this one
def draw_chart(element, points: list): ...


@js("https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/+esm", name="default")
def confetti(): ...


@component
def Sales(points: list):
    return div(
        div(className="h-64", use=lambda el: draw_chart(el, points)),
        button("Celebrate", on_click=lambda: confetti()),
    )`}
                />
                <Table
                  head={["", "Detail"]}
                  rows={[
                    [<C key="a">@js(module, name=...)</C>, <>Declares a JavaScript export. <C key="b">module</C> is a file beside the Python file (<C key="c">./chart.js</C>) or a URL; <C key="d">name</C> is its name in JavaScript when it differs, or <C key="e">&quot;default&quot;</C>. The body stays <C key="f">...</C>: the compiler checks calls against the parameters and writes an <C key="g">import</C>.</>],
                    ["Calling it", <>Anywhere a helper goes: a view (<C key="a">p(format_date(ts))</C>), a handler, <C key="b">on_mount</C>, or a helper&apos;s own line. A default written in Python is passed along, and <C key="c">-&gt; str</C> says what comes back.</>],
                    [<C key="a">use=lambda el: ...</C>, <>Gives the element to JavaScript once it is on the page, and again when what it reads changes. A function it returns is called before the next run and when the element leaves, so a chart or a map takes itself down.</>],
                    ["Setting state from JavaScript", <>Pass it a setter, <C key="a">locate(set_place)</C>, and it can call it whenever its answer is ready. From 0.23.0, a parameter hinted <C key="b">Callable</C> also takes a handler: a lambda, <C key="c">watch_clicks(el, lambda n: set_clicks(clicks + n))</C>, or a <C key="d">def</C> of the component&apos;s by name.</>],
                    ["The files", <>A local file is served by <C key="a">spidder dev</C> and copied by <C key="b">spidder build</C>, with the app&apos;s own files it imports. A bare package name (<C key="c">&quot;chart.js&quot;</C>) needs a bundler, so it is an error that suggests a CDN URL.</>],
                  ]}
                />
                <H3 id="wrapping">What you write in JavaScript</H3>
                <P>
                  Nothing, for a library that exports a function you can call, as the confetti above. A few lines, for one
                  that needs setting up: <C>@js</C> calls functions, not classes, so wrap it in one.
                </P>
                <CodeBlock
                  lang="javascript"
                  title="chart.js, beside the Python file"
                  code={`import Chart from "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/auto/+esm";

export function drawChart(element, points) {
  const canvas = document.createElement("canvas");
  element.append(canvas);
  const chart = new Chart(canvas, {
    type: "line",
    data: { labels: points.map((_, i) => i), datasets: [{ data: points }] },
  });
  // spidder calls this before it draws again, and when the element leaves.
  return () => {
    chart.destroy();
    canvas.remove();
  };
}`}
                />
      </>
    ),
  },
  pages: {
    title: "Pages",
    body: () => (
      <>
                <P>
                  <C>Router</C> shows the <Strong>page for the URL&apos;s path</Strong>, from a table of paths and the
                  components that draw them. New in 0.6.0.
                </P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, Router, navigate, div, nav, a, h1, button


@component
def Person(id: str):
    return div(
        h1(f"Person {id}"),
        button("Back to everyone", on_click=lambda: navigate("/people")),
    )


@component
def App():
    return div(
        nav(a("Home", href="/"), a("People", href="/people")),
        Router(
            {
                "/": Home,
                "/people": People,
                "/people/<id>": Person,
            },
            not_found=NotFound,
        ),
    )`}
                />
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    [<C key="a">{"<param>"}</C>, <>Matches any one part of the path. The page gets it as the prop of the same name, as a string: <C key="b">/people/42</C> shows <C key="c">Person(id=&quot;42&quot;)</C>.</>],
                    ["Fixed text wins", <>Where two paths could match, fixed text beats a param, so <C key="a">/people/new</C> can have its own page whatever the table&apos;s order.</>],
                    [<C key="a">not_found=</C>, <>The page for any other path. It takes no props. Without it, nothing shows.</>],
                    ["Links", <><C key="a">a(&quot;People&quot;, href=&quot;/people&quot;)</C> changes the page without reloading it, and the back button works. Links to other sites, links with <C key="b">target</C> or <C key="c">download</C>, and Ctrl- or Cmd-clicks behave as they always do.</>],
                    [<C key="a">navigate(&quot;/people&quot;)</C>, <>The same from an event handler. A <C key="b">javascript:</C> address is refused with an error, since opening it would run its code (from 0.9.1).</>],
                    ["One page, new params", <>Moving from <C key="a">/people/1</C> to <C key="b">/people/2</C> keeps the page: its state survives, and only the nodes that read <C key="c">id</C> are written. <C key="d">spidder explain</C> lists those wires.</>],
                  ]}
                />
                <H3>Checked when you compile</H3>
                <P>
                  Each page must be a component, named rather than called; each param must be one of its props, typed{" "}
                  <C>str</C> or not at all; every prop a page needs must come from its path; and no two paths can have
                  the same shape, such as <C>/people/&lt;id&gt;</C> and <C>/people/&lt;name&gt;</C>. Each mistake is
                  reported at its line, before anything runs.
                </P>
                <H3 id="head">The page&apos;s title and description</H3>
                <P>
                  Search results, link previews in chat apps and social sites, and the browser tab before the app loads
                  all read the page&apos;s HTML, not the app. Name the page in <C>pyproject.toml</C>. New in 0.20.1.
                </P>
                <CodeBlock
                  lang="bash"
                  title="pyproject.toml"
                  code={`[tool.spidder]
title = "Team directory"
description = "Find anyone on the team, by name or role."`}
                />
                <P>
                  <C>spidder build</C> writes them into <C>index.html</C> as <C>&lt;title&gt;</C>,{" "}
                  <C>&lt;meta name=&quot;description&quot;&gt;</C> and the Open Graph tags link previews read (
                  <C>og:title</C>, <C>og:description</C>, <C>og:type</C>). <C>spidder dev</C> names the tab the same way.
                </P>
                <List>
                  <li>
                    <Strong>Without a title</Strong>, the page is named after the project, <C>name</C> under{" "}
                    <C>[project]</C>; with no <C>pyproject.toml</C>, after the component it mounts. Before 0.20.1, every
                    app was named after its component, usually <C>App</C>. <C>spidder new</C> writes a <C>title</C> from
                    the folder&apos;s name.
                  </li>
                  <li>
                    <Strong>Without a description</Strong>, none is written, rather than an empty one: a search engine
                    then picks text from the page.
                  </li>
                  <li>
                    <Strong>Text in quotes</Strong>, as TOML writes it: <C>title = &quot;Say \&quot;hi\&quot;&quot;</C>.
                    Anything else stops the build with an error that says so.
                  </li>
                </List>
                <H3 id="title">The tab&apos;s title</H3>
                <P>
                  <C>page_title(text)</C> names the browser tab while the component is on the page. New in 0.19.1.
                </P>
                <CodeBlock
                  lang="python"
                  code={`@component
def Person(id: str):
    person = find(id)
    page_title(f"{person['name']} · People" if person else "No one · People")
    return h1(person["name"] if person else f"No one called {id}")`}
                />
                <List>
                  <li>
                    <Strong>It follows state.</Strong> A title that reads state, such as{" "}
                    <C>page_title(f&quot;({"{"}unread{"}"}) Inbox&quot;)</C>, changes with it. A handler changes the
                    title by setting that state.
                  </li>
                  <li>
                    <Strong>The newest wins.</Strong> The tab shows the newest title still on the page, so a page the{" "}
                    <C>Router</C> shows names itself over the layout around it. When the last one leaves, the
                    project&apos;s <A href="#head">title</A> comes back, on a page pre-rendered under its own title
                    too (from 0.20.5).
                  </li>
                  <li>
                    <Strong>A line of the body.</Strong> It goes on a line of its own in the component&apos;s body, not
                    in a handler or a helper, and takes one string. It is <C>page_title</C>, not <C>title</C>, because{" "}
                    <C>title</C> is SVG&apos;s element. In a test, <C>screen.title</C> reads it.
                  </li>
                </List>
                <H3 id="errors">When a page raises an error</H3>
                <P>
                  New in 0.7.0. A page can fail while it runs: <C>int(id)</C> at <C>/people/abc</C> raises <C>ValueError</C>, as in
                  Python. The router takes that page away and shows the <C>error=</C> page in its place, given the error
                  as <C>message</C>:
                </P>
                <CodeBlock
                  lang="python"
                  code={`@component
def Oops(message: str):
    return p(f"Something went wrong: {message}")


Router({"/people/<id>": Person}, not_found=NotFound, error=Oops)`}
                />
                <Table
                  head={["Rule", "Detail"]}
                  rows={[
                    [<C key="a">message</C>, <>The error&apos;s type and text: <C key="b">ValueError: invalid literal for int() with base 10: &apos;abc&apos;</C>. The compiler checks that the error page needs nothing else.</>],
                    ["Built or later", <>The page is replaced whether it fails while it is built, or later, when a param or a state it reads changes.</>],
                    ["Recovering", <>The next change of path builds its page afresh. Going back to the address that failed fails again.</>],
                    [<>Without <C key="a">error=</C></>, <>Nothing is shown in the page&apos;s place, never a page left half-updated.</>],
                    ["Event handlers", <>An error in an <C key="a">on_click</C> or another handler isn&apos;t the page&apos;s: the page stays, and the error is reported.</>],
                    ["Timers and fetches", <>Errors in <C key="a">every</C>, <C key="b">after</C> and <C key="c">then=</C> callbacks are not treated as the page&apos;s.</>],
                  ]}
                />
                <P>
                  Outside a router too, a computed value whose calculation raises raises again wherever it is read, as in
                  Python. What shows it keeps its last good text, or stays empty, and never shows a stand-in such as{" "}
                  <C>NaN</C>; it recovers once the calculation succeeds. Each error is reported once, in the browser&apos;s
                  console, and <C>spidder dev</C> also shows it in a panel on the page, with the component and the file it
                  came from.
                </P>
                <H3>The URL as live values</H3>
                <P>
                  <C>path, query = location()</C> gives any component the path within the app and the query string, as a
                  dict. A nav bar can mark the page shown, and a search page can keep its query in the URL:
                </P>
                <CodeBlock
                  lang="python"
                  code={`from urllib.parse import urlencode


@component
def NavLink(label: str, to: str):
    path, _ = location()
    return a(label, href=to, className="font-semibold" if path == to else "")


@component
def Search():
    _, query = location()
    return div(
        input(value=query.get("q", ""),
              on_input=lambda text: navigate("?" + urlencode({"q": text}), replace=True)),
        p(f"Results for {query.get('q', '')}"),
    )`}
                />
                <P>
                  <C>replace=True</C> changes the URL without adding a visit to the history, so typing doesn&apos;t fill
                  the back button. A key that appears twice gives its first value. Going back or forward returns to where
                  the page was scrolled, once it is rebuilt; a new page starts at the top, or at its <C>#section</C>.
                </P>
                <P>
                  <C>navigate(&quot;?page=2&quot;, scroll=False)</C> adds the visit and leaves the page where it is, for a
                  list halfway down that keeps its page in the URL. New in 0.23.4.
                </P>
                <P>
                  In an app with no <C>Router</C>, a link to another path loads that page from the server, as on any site,
                  unless a component reads the path. Write <C>_</C> for one you don&apos;t use, as <C>Search</C> does. Until
                  0.23.4, such a link changed the address and nothing else.
                </P>
                <H3 id="url">Text in a URL</H3>
                <P>
                  Some characters mean something in a URL: <C>/</C> divides the path, <C>?</C> starts the query,{" "}
                  <C>&amp;</C> divides it, <C>#</C> ends it and <C>+</C> is a space. Text that holds one has to be{" "}
                  <Strong>encoded</Strong> before it goes in, each such character written as <C>%</C> and two hex
                  digits. New in 0.7.0, Python&apos;s own functions do it, compiled:
                </P>
                <CodeBlock
                  lang="python"
                  code={`from urllib.parse import quote, quote_plus, urlencode

navigate("?" + urlencode({"q": text}))          # R&D  ->  ?q=R%26D
a(name, href="/people/" + quote(name, safe=""))  # UI/UX -> /people/UI%2FUX`}
                />
                <Table
                  head={["Function", "For", "Gives"]}
                  rows={[
                    [<C key="a">urlencode(query, doseq=False, safe=&quot;&quot;)</C>, "a whole query string, from a dict", <><C key="b">urlencode({"{"}&quot;q&quot;: &quot;a&amp;b c&quot;{"}"})</C> is <C key="c">q=a%26b+c</C>. With <C key="d">doseq=True</C>, a list value gives the key once per item.</>],
                    [<C key="a">quote(text, safe=&quot;/&quot;)</C>, "one part of a path", <><C key="b">quote(&quot;a b&quot;)</C> is <C key="c">a%20b</C>. Pass <C key="d">safe=&quot;&quot;</C> to encode <C key="e">/</C> too, so a name with a slash stays one param.</>],
                    [<C key="a">quote_plus(text, safe=&quot;&quot;)</C>, "one value in a query string", <><C key="b">quote_plus(&quot;a b&quot;)</C> is <C key="c">a+b</C>: as <C key="d">quote</C>, with spaces as <C key="e">+</C>.</>],
                  ]}
                />
                <List>
                  <li>
                    <Strong>You get the text back as it was.</Strong> The router decodes each param, and{" "}
                    <C>location()</C> decodes each query value, so <C>/people/UI%2FUX</C> shows{" "}
                    <C>Person(name=&quot;UI/UX&quot;)</C>, and <C>?q=R%26D</C> gives <C>query[&quot;q&quot;] == &quot;R&amp;D&quot;</C>.
                  </li>
                  <li>
                    <Strong>CPython&apos;s answers.</Strong> Each function gives what CPython gives, checked against it, and
                    takes its arguments the same way, by position or by name.
                  </li>
                  <li>
                    <Strong>Imported by name.</Strong> Write <C>from urllib.parse import quote</C>, then{" "}
                    <C>quote(...)</C>, or <C>import urllib.parse</C> and <C>urllib.parse.quote(...)</C>. A helper of your own called <C>quote</C> stays yours unless the file imports
                    Python&apos;s.
                  </li>
                  <li>
                    <Strong>Not supported:</Strong> <C>encoding=</C>, <C>errors=</C>, <C>quote_via=</C>, and the
                    module&apos;s other functions. <C>urlencode</C> also takes a list of pairs written as lists, since a
                    tuple is a list in the browser.
                  </li>
                </List>
                <H3 id="online">Putting an app with pages online</H3>
                <P>
                  A static host has no file at <C>/people/42</C>, so it must be told to show the app there.{" "}
                  <C>spidder build --host</C> writes what each host reads:
                </P>
                <Table
                  head={[<C key="a">--host</C>, "Writes", "For"]}
                  rows={[
                    [<><C key="a">github</C> (the default)</>, <><C key="b">404.html</C>, the app again</>, "GitHub Pages"],
                    [<C key="a">netlify</C>, <><C key="b">_redirects</C>: <C key="c">{"/* /index.html 200"}</C></>, "Netlify"],
                    [<C key="a">vercel</C>, <><C key="b">vercel.json</C> with the same rewrite</>, <>Vercel, deploying the folder itself (<C key="c">vercel deploy dist</C>)</>],
                    [<C key="a">cloudflare</C>, "nothing", <>Cloudflare Pages, which shows <C key="b">index.html</C> for unknown paths as long as there is no <C key="c">404.html</C></>],
                    [<C key="a">surge</C>, <><C key="b">200.html</C>, the app again</>, "Surge"],
                  ]}
                />
                <P>
                  An app served from a sub-folder, such as a GitHub Pages project site at <C>you.github.io/myapp/</C>, is
                  built with <C>--base /myapp/</C>. Its paths stay as written: <C>&quot;/people&quot;</C> in the table,{" "}
                  <C>a(href=&quot;/people&quot;)</C> and <C>navigate(&quot;/people&quot;)</C> all mean{" "}
                  <C>/myapp/people</C>, and <C>location()</C> gives <C>/people</C>. A link or image written <C>/...</C>{" "}
                  gets the folder in front; other addresses are left alone. Both can go in <C>pyproject.toml</C>:
                </P>
                <CodeBlock
                  lang="bash"
                  title="pyproject.toml"
                  code={`[tool.spidder]
base = "/myapp/"
host = "github"`}
                />
                <P>
                  <C>spidder deploy</C> builds with the same <C>--host</C> and puts the folder online, and on GitHub Pages
                  works out the <C>--base</C> from the repository&apos;s name. See{" "}
                  <A href="/docs/cli#deploy">spidder deploy</A>. From 0.19.0.
                </P>
                <Callout kind="note" title="GitHub Pages answers 404">
                  GitHub Pages serves <C>404.html</C> with the status 404: people see the right page, but a search engine
                  sees a missing one. <C>spidder dev</C> serves an app with pages at every path, always from the root.
                </Callout>
                <H3 id="prerender">Ready-made HTML for public pages</H3>
                <P>
                  <C>spidder build</C> (and <C>spidder deploy</C>, which builds) writes each page&apos;s HTML as well:{" "}
                  <C>about/index.html</C> for <C>/about</C>, and <C>index.html</C> for <C>/</C>. A browser on your
                  machine (Chrome, Chromium, Edge or Firefox, as <C>spidder test</C> finds one; nothing is downloaded)
                  opens the built app at each path, waits until nothing on the page has changed for a moment, and saves
                  what it shows. A visitor sees the page before the JavaScript loads, and search engines and link
                  previews read its text without running any. On by default from 0.20.2; from 0.16.0 with{" "}
                  <C>--prerender</C>.
                </P>
                <List>
                  <li>
                    <Strong>Without a browser</Strong>, the build says so in one line and goes on without the
                    pages&apos; HTML. To have it fail instead, ask for it: <C>--prerender</C>, or{" "}
                    <C>prerender = true</C> under <C>[tool.spidder]</C>. <Strong>To turn it off</Strong>,{" "}
                    <C>--no-prerender</C>, or <C>prerender = false</C>.
                  </li>
                  <li>
                    <Strong>Every build runs the app.</Strong> Code that runs when a page shows, such as{" "}
                    <C>on_mount</C>, a <C>fetch</C> from another site or an analytics call, runs in that browser on each
                    build, and a build takes longer: it waits up to 60 seconds for a slow page. If a build must not run
                    the app, use <C>--no-prerender</C>.
                  </li>
                  <li>
                    <Strong>Pages with a param</Strong> (<C>/people/&lt;id&gt;</C>) have no HTML of their own: there is no
                    list of ids to make them for. The host shows them the app&apos;s page, as before, and a small script
                    stops the home page&apos;s HTML showing there.
                  </li>
                  <li>
                    <Strong>It is not hydration.</Strong> When the script loads, the app is built again in place of the
                    HTML, in one step, so nothing flickers. Until then, links work as plain links, and buttons do nothing.
                  </li>
                  <li>
                    <Strong>What a visitor types before then is kept.</Strong> Inputs in the HTML take what is typed,
                    picked or ticked; when the app is built, each goes into the app&apos;s matching input (by{" "}
                    <C>id</C>, then <C>name</C>, <C>aria-label</C> or <C>placeholder</C>, then by its place), as if
                    typed there, so its <C>on_input</C> runs and a search typed early runs. The focus and the cursor stay
                    where they were. From 0.20.2.
                  </li>
                  <li>
                    <Strong>What the browser shows at build time is what is saved</Strong>, once nothing has changed for
                    300 ms (or after 5 seconds). There is no backend while it builds, so a page that asks your own{" "}
                    <C>/api/...</C> for data gets no HTML of its own, and the build says so. A page that differs for each
                    visitor shows them the build&apos;s copy until the script loads.
                  </li>
                  <li>
                    <Strong>Each page keeps its title.</Strong> A page that calls <C>page_title(&quot;Reports&quot;)</C>{" "}
                    has <C>&lt;title&gt;Reports&lt;/title&gt;</C> in its HTML, and the same <C>og:title</C>, so its
                    search result and link preview name it. The others keep the project&apos;s{" "}
                    <A href="#head">title</A>. New in 0.20.1.
                  </li>
                </List>
                <H3 id="split">Loading each page&apos;s code when it shows</H3>
                <P>
                  <C>spidder build --split</C> puts each page a <C>Router</C> shows in a file of its own (
                  <C>_pages/About.js</C>), loaded the first time the page shows and kept after that, so the first visit
                  loads the app and the page it opens on, not every page. The main bundle keeps the runtime, what is shown
                  outside the <C>Router</C>, and every component that more than one page uses. <C>split = true</C> under{" "}
                  <C>[tool.spidder]</C> makes it the default. From 0.16.0.
                </P>
                <List>
                  <li>
                    <Strong>Pages in files of their own split.</Strong> The components of the file you build are all
                    exported from the bundle, so a page defined there stays in it: <C>from pages.about import About</C>{" "}
                    splits, <C>def About()</C> beside <C>App</C> does not. Nor does a page also shown outside the{" "}
                    <C>Router</C>.
                  </li>
                  <li>
                    <Strong>The first time a page shows, it waits for its file.</Strong> It shows nothing until the file
                    arrives; later visits build it at once. A file that can&apos;t load shows the <C>Router</C>&apos;s
                    error page, and going to the page again tries again.
                  </li>
                  <li>
                    <Strong>It pays off as pages grow.</Strong> The runtime is the same size either way: for three small
                    pages, the main bundle is 15.4 KB split against 15.8 KB whole.
                  </li>
                </List>
                <P>
                  The two work together: with both, each page&apos;s HTML is made from the split build.
                </P>
                <P>
                  The tutorial&apos;s <A href="/docs/learn/pages">Pages</A> chapter builds a team directory with pages,
                  running live in a frame with its own address bar.
                </P>
                <P>
                  An app without a <C>Router</C>, at the site&apos;s root, is built exactly as before. <C>Router</C>,{" "}
                  <C>navigate</C> and <C>location</C> are reserved: a component can&apos;t be called any of them.
                </P>
      </>
    ),
  },
  testing: {
    title: "Testing",
    body: () => (
      <>
                <P>
                  Tests are <Strong>Python too</Strong>. A test puts a component on a page, acts on it as a person
                  would, and asserts what the page shows. <C>spidder test</C> compiles the tests and runs them in a
                  browser already on your machine, so they test the JavaScript your users get, with no browser to
                  download. From 0.11.0; <C>calls()</C> and <C>wait()</C> from 0.12.0.
                </P>
                <CodeBlock
                  lang="python"
                  title="tests/test_counter.py"
                  code={`from spidder.testing import click, render

from components.counter import Counter


def test_starts_at_zero():
    screen = render(Counter())
    assert screen.has(text="0")


def test_counts_each_click():
    screen = render(Counter())
    button = screen.find(role="button", name="Click me")
    click(button)
    click(button)
    assert screen.find(text="2").tag == "p"`}
                />
                <P>
                  <C>spidder new</C> makes this file, so a new project has tests from the start. A file holds tests when
                  it is named <C>test_*.py</C> or <C>*_test.py</C> and imports <C>spidder.testing</C>; each function in
                  it named <C>test_...</C> is a test. Test files that don&apos;t import <C>spidder.testing</C>, such as
                  a backend&apos;s pytest tests, are left alone.
                </P>
                <CodeBlock
                  lang="bash"
                  title="Terminal"
                  code={`$ spidder test
spidder test: 8 tests in 4 files, in Chrome (headless)

tests/test_counter.py ..F
tests/test_people.py .
tests/test_photos.py .
tests/test_todos.py ...

FAILED tests/test_counter.py::test_counts_to_three
tests/test_counter.py:22
    assert screen.find(css="p").text == "3"
AssertionError: assert '1' == '3'

1 failed, 7 passed in 0.37s`}
                />
                <P>
                  A dot is a test that passed. A test that fails shows the line it failed on and why, and{" "}
                  <C>assert</C> shows both sides of a comparison. Each test runs in a page of its own, so state, shared
                  state included, starts fresh in every test.
                </P>

                <H3 id="finding">Finding elements</H3>
                <P>
                  Find an element by <Strong>what a person sees</Strong>: its text, its role and name, or its label. A
                  test written that way keeps passing when you change classes or markup, and fails when a person would
                  no longer find the button.
                </P>
                <Table
                  head={["Find", "Matches"]}
                  rows={[
                    [<C key="a">screen.find(text=&quot;Save&quot;)</C>, "The innermost element whose text is Save, with runs of white space read as one space"],
                    [<C key="a">screen.find(role=&quot;button&quot;, name=&quot;Save&quot;)</C>, <>An element by its role, as a screen reader announces it: <C key="b">button</C>, <C key="c">link</C>, <C key="d">heading</C>, <C key="e">textbox</C>, <C key="f">checkbox</C>, <C key="g">list</C>, <C key="h">listitem</C> and so on. <C key="i">name=</C> is its accessible name</>],
                    [<C key="a">screen.find(label=&quot;Email&quot;)</C>, <>The field a label names: a <C key="b">label</C> around it or pointing at it, or its <C key="c">aria_label</C></>],
                    [<C key="a">screen.find(css=&quot;.total&quot;)</C>, "A CSS selector, for when nothing a person sees fits"],
                  ]}
                />
                <P>
                  <C>find</C> looks only at elements a person could see, and waits up to a second for{" "}
                  <Strong>exactly one</Strong> match, so a page that is still updating has time to. If it finds none, or several, the test fails with what the page does show:
                </P>
                <CodeBlock
                  lang="bash"
                  code={`LookupError: find(text='Save') found nothing. The page shows: 'Add'.`}
                />
                <P>
                  <C>find_all</C> gives every match, in page order, and <C>has</C> says whether there is one. An element
                  can <C>find</C> inside itself too: <C>row.find(role=&quot;button&quot;, name=&quot;Delete&quot;)</C>.
                </P>
                <Table
                  head={["On an element", "Is"]}
                  rows={[
                    [<C key="a">text</C>, "The text of everything in it, with runs of white space as one space. Neighbouring elements' text runs together, so to check one part, find it"],
                    [<C key="a">value</C>, "A field's value"],
                    [<><C key="a">checked</C>, <C key="b">disabled</C>, <C key="c">focused</C>, <C key="d">visible</C></>, <><C key="e">True</C> or <C key="f">False</C></>],
                    [<><C key="a">tag</C>, <C key="b">classes</C></>, <>Its tag, such as <C key="c">&quot;p&quot;</C>, and its list of class names</>],
                    [<C key="a">attr(&quot;href&quot;)</C>, <>Any attribute, or <C key="b">None</C></>],
                  ]}
                />

                <H3 id="acting">Acting on the page</H3>
                <Table
                  head={["Call", "Does what a person does"]}
                  rows={[
                    [<C key="a">click(button)</C>, "Clicks it"],
                    [<C key="a">fill(field, &quot;Ada&quot;)</C>, "Types into a text field, replacing what was there"],
                    [<C key="a">choose(select, &quot;Large&quot;)</C>, "Chooses an option by the text it shows, or its value"],
                    [<><C key="a">check(box)</C>, <C key="b">check(box, False)</C></>, "Ticks a checkbox or radio button, or clears a checkbox"],
                    [<C key="a">press(field, &quot;Enter&quot;)</C>, "Presses a key. Enter in a text field sends its form"],
                    [<C key="a">submit(form)</C>, "Sends a form, given the form or anything in it"],
                    [<C key="a">pick(field, &quot;beach.jpg&quot;)</C>, <>Picks files on a file input; see <A key="b" href="#files">Files</A></>],
                    [<C key="a">scroll(box, 400)</C>, <>Scrolls an element that scrolls to 400 pixels from its top, so its <C key="b">on_scroll</C> hears it. From 0.20.2. A test&apos;s page has no Tailwind, so a box scrolls there only with <C key="c">overflow-y: auto</C> in its <C key="d">style=</C>; from 0.20.7, <C key="e">scroll()</C> fails, saying so, on one that can&apos;t</>],
                    [<C key="a">fire(video, &quot;ended&quot;)</C>, <>Says what a video, an audio or an image did by itself; see <A key="b" href="#media">Video, audio and images</A></>],
                  ]}
                />
                <P>
                  Each waits for the page to update before the test goes on, so the next line sees the new page. A
                  click on a disabled button fails the test, as it would do nothing for a person. An error in the app,
                  such as a <C>ZeroDivisionError</C> as the page updates after a click, fails the test at the line that
                  caused it.
                </P>
                <P>
                  Other functions in a test file can find, act and <C>assert</C> too, so tests can share steps:{" "}
                  <C>add_todo(screen, &quot;Milk&quot;)</C>. A test imports what it tests as the app does, from the
                  project&apos;s folder (<C>components.counter</C>), or from beside the test file, as pytest does.
                </P>

                <H3 id="server">Standing in for the server</H3>
                <P>
                  A component that <A href="/docs/fetching">fetches</A> or <A href="/docs/sending">sends</A> needs a
                  server. In a test, <C>mock_fetch</C> answers for it, so the test needs no server and gets the same
                  answer every time:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/todos.py"
                  code={`from spidder import component, state, div, p, ul, li, form, input, button, fetch, post


@component
def Todos():
    todos, loading, error, reload = fetch("/api/todos")
    text, set_text = state("")
    add, adding, add_error = post("/api/todos", then=reload)
    return div(
        p(f"Could not load: {error}", role="alert") if error else None,
        ul([li(todo["title"], key=todo["title"]) for todo in todos] if todos else None),
        form(
            input(value=text, on_input=set_text, aria_label="New todo"),
            button("Add", type="submit"),
            on_submit=lambda: add({"title": text}),
        ),
    )`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_todos.py"
                  code={`from spidder.testing import fill, mock_fetch, render, submit

from components.todos import Todos


def test_shows_the_todos():
    mock_fetch("/api/todos", json=[{"title": "Milk"}, {"title": "Eggs"}])
    screen = render(Todos())
    assert [item.text for item in screen.find_all(role="listitem")] == ["Milk", "Eggs"]


def test_adds_a_todo():
    mock_fetch("/api/todos", json=[])
    added = mock_fetch("/api/todos", method="POST", json={"title": "Bread"})
    screen = render(Todos())
    fill(screen.find(label="New todo"), "Bread")
    submit(screen.find(label="New todo"))
    assert added.requests[0].json == {"title": "Bread"}


def test_says_when_the_server_fails():
    mock_fetch("/api/todos", status=500)
    screen = render(Todos())
    assert screen.find(role="alert").text == "Could not load: 500 Internal Server Error"`}
                />
                <Table
                  head={["mock_fetch(url, ...)", "Is"]}
                  rows={[
                    [<><C key="a">json=</C>, <C key="b">text=</C></>, "The answer's body: JSON, or text"],
                    [<C key="a">status=</C>, <><C key="b">200</C> unless given. <C key="c">status=500</C> tests what the app does when the server fails</>],
                    [<C key="a">method=</C>, <><C key="b">&quot;GET&quot;</C> unless given. A mock answers only its method</>],
                    [<C key="a">delay=</C>, <>Seconds before it answers, such as <C key="b">0.2</C>, so a test can see the page while it loads, then <C key="c">find</C> what the answer brings, or <C key="d">wait(0.2)</C> for it. The answer comes only in one of these two, so a slow machine doesn&apos;t change what the test sees (from 0.24.2)</>],
                    [<><C key="a">pieces=</C>, <C key="b">every=</C>, <C key="c">cut_off=</C></>, <>An answer in pieces, for <C key="d">stream=</C>; see <A key="e" href="/docs/streaming#stream-tests">Streaming</A> (from 0.24.11)</>],
                  ]}
                />
                <List>
                  <li>
                    <Strong>Set it up before the app fetches</Strong>, usually before <C>render</C>. The newest mock for
                    a method and path answers, so a test can mock the same URL again for what the app fetches next. A
                    mock with <C>?</C> in its URL answers only that query.
                  </li>
                  <li>
                    <Strong>What was sent:</Strong> <C>mock_fetch</C> gives back a mock whose <C>requests</C> list each
                    request it answered, with <C>method</C>, <C>url</C>, <C>json</C>, <C>text</C>, <C>form</C>,{" "}
                    <C>files</C> and <C>headers</C>.
                  </li>
                  <li>
                    <Strong>Nothing goes out.</Strong> A fetch that no mock answers fails the test, with the line to
                    add:
                  </li>
                </List>
                <CodeBlock
                  lang="bash"
                  code={`RuntimeError: the app fetched GET /api/todos, which no mock_fetch() answers: add mock_fetch("/api/todos", json=...) before it is fetched`}
                />

                <H3 id="callbacks">What a component calls back</H3>
                <P>
                  A component that tells its parent something, through a <A href="/docs/callbacks">callback prop</A>,
                  is tested with <C>calls()</C> in place of the parent: a callback that keeps the arguments of each
                  call. <A href="#recipes">What a form sends</A> shows one.
                </P>
                <List>
                  <li>
                    <C>saved.calls</C> lists the arguments of each call, first to last: <C>[[&quot;Ada&quot;]]</C> after
                    one call with <C>&quot;Ada&quot;</C>, <C>[[], []]</C> after two calls with none, <C>[]</C> before any.
                  </li>
                  <li>
                    A name set to <C>calls()</C> in a test, and to nothing else, can be given to any callback prop:{" "}
                    <C>saved = calls()</C>, then <C>render(NameForm(on_save=saved))</C>.
                  </li>
                  <li>
                    A list won&apos;t do: a lambda can&apos;t change one in place, in a test as in an app, and the error
                    says to use <C>calls()</C>.
                  </li>
                </List>

                <H3 id="timers">Timers</H3>
                <P>
                  <C>wait(seconds)</C> lets that much time pass on the page&apos;s clock, at once. Each{" "}
                  <A href="/docs/lifetime">after and every</A> due by then runs, in order, and the page updates after
                  each, so a test of something three seconds away takes a fraction of a second:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/forms.py"
                  code={`@component
def Toast():
    shown, set_shown = state(True)
    after(3, lambda: set_shown(False))
    return div(p("Saved") if shown else None)`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_forms.py"
                  code={`def test_the_toast_goes_after_3_seconds():
    screen = render(Toast())
    assert screen.has(text="Saved")
    wait(3)
    assert not screen.has(text="Saved")`}
                />
                <List>
                  <li>
                    <C>every(1, ...)</C> runs three times in <C>wait(3)</C>. A <C>mock_fetch(delay=2)</C> answer arrives
                    in <C>wait(2)</C>.
                  </li>
                  <li>
                    A test that doesn&apos;t call <C>wait</C> sees its timers run as time really passes.
                  </li>
                  <li>
                    <C>wait</C> takes 0 or more seconds. One that would run more than 10,000 timers, such as a long wait
                    over a fast <C>every</C>, stops the test with an error.
                  </li>
                </List>

                <H3 id="pages">Pages at a path</H3>
                <P>
                  <C>render(App(), url=&quot;/people/42&quot;)</C> opens an app with a{" "}
                  <A href="/docs/pages">Router</A> at that path. <C>screen.url</C> is the path it is at now, after a
                  link or <C>navigate()</C>, and <C>screen.title</C> is the tab&apos;s title, as{" "}
                  <A href="/docs/pages#title">page_title()</A> set it (from 0.19.1):
                </P>
                <CodeBlock
                  lang="python"
                  title="tests/test_people.py"
                  code={`from spidder.testing import click, render

from components.people import App


def test_opens_at_a_person():
    screen = render(App(), url="/people/42")
    assert screen.find(role="heading").text == "Person 42"
    click(screen.find(role="button", name="Back to everyone"))
    assert screen.url == "/people"`}
                />

                <H3 id="files">Files</H3>
                <P>
                  <C>pick</C> picks files on a file input, as a person would: one name for each file, and{" "}
                  <C>multiple=True</C> on the input for more than one. Each is a small file with that name, and a type
                  from its name, or from <C>type=</C>. An <A href="/docs/uploads">upload</A> goes to{" "}
                  <C>mock_fetch</C> like any other request, progress included:
                </P>
                <CodeBlock
                  lang="python"
                  title="tests/test_photos.py"
                  code={`from spidder.testing import click, mock_fetch, pick, render

from components.photos import Photos


def test_uploads_what_was_picked():
    sent = mock_fetch("/api/photos", method="POST", json={"saved": 2})
    screen = render(Photos())
    pick(screen.find(label="Photos"), "beach.jpg", "dog.png")
    assert [item.text for item in screen.find_all(role="listitem")] == ["beach.jpg", "dog.png"]
    click(screen.find(text="Upload"))
    assert screen.has(text="Saved 2 photos")
    assert sent.requests[0].files == ["beach.jpg", "dog.png"]`}
                />

                <H3 id="media">Video, audio and images</H3>
                <P>
                  In a test, no file plays or loads, and nothing the browser&apos;s own loading reports is heard, so a
                  test gives the same result each time. <C>fire(element, event)</C> says what a video, an audio or an
                  image did, having first set what it reports. New in 0.20.0:
                </P>
                <CodeBlock
                  lang="python"
                  code={`fire(video, "loadedmetadata", duration=95)
fire(video, "play")
fire(video, "timeupdate", current_time=30)
fire(video, "volumechange", volume=0.5, muted=True)
fire(video, "ended")              # pauses it too, so on_pause runs, as in a browser
fire(video, "error")              # its file wasn't found
fire(img, "load", width=800, height=600)
fire(img, "error")`}
                />
                <Table
                  head={["On a found video or audio", "Is"]}
                  rows={[
                    [<C key="a">paused</C>, <><C key="b">True</C> or <C key="c">False</C></>],
                    [<C key="a">current_time</C>, "Where it is, in seconds"],
                    [<C key="a">duration</C>, <>How long it is, or <C key="b">None</C> until <C key="c">fire(video, &quot;loadedmetadata&quot;, duration=...)</C></>],
                    [<><C key="a">volume</C>, <C key="b">muted</C>, <C key="c">playback_rate</C></>, "Its volume, from 0 to 1, whether it is muted, and its speed"],
                  ]}
                />
                <P>
                  The app&apos;s own <C>paused=</C>, <C>current_time=</C>, <C>volume=</C> and <C>playback_rate=</C>{" "}
                  set these as they would in a browser, and the video answers with the events a browser sends:{" "}
                  <C>click()</C> on a Play button that sets <C>paused=False</C> sends <C>play</C>, so{" "}
                  <C>on_play</C> runs. See <A href="/docs/media#testing">Images, video and audio</A> for a whole test.
                </P>

                <H3 id="recipes">How do I test...</H3>
                <P>
                  Each answer is a component and the tests that check it, laid out as in a project made by{" "}
                  <C>spidder new</C>. For a whole app tested step by step, see{" "}
                  <A href="/docs/learn/testing-app">Testing your app</A>.
                </P>
                <P>
                  <Strong>...what a form sends?</Strong>
                </P>
                <P>
                  Give the form <C>calls()</C> where its parent&apos;s callback would go, fill it in as a person would, and
                  check what it was called with:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/signup.py"
                  code={`from typing import Callable

from spidder import component, state, form, label, input, select, option, button


@component
def SignUp(on_sign_up: Callable[[str, str, bool], None]):
    email, set_email = state("")
    plan, set_plan = state("Free")
    news, set_news = state(False)
    return form(
        label("Email", input(type="email", value=email, on_input=set_email)),
        label("Plan", select(option("Free"), option("Pro"), value=plan, on_change=set_plan)),
        label(input(type="checkbox", checked=news, on_change=set_news), "Send me news"),
        button("Sign up", type="submit", disabled=email == ""),
        on_submit=lambda: on_sign_up(email, plan, news),
    )`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_signup.py"
                  code={`from spidder.testing import calls, check, choose, click, fill, render

from components.signup import SignUp


def test_sends_what_was_filled_in():
    signed_up = calls()
    screen = render(SignUp(on_sign_up=signed_up))
    fill(screen.find(label="Email"), "ada@example.com")
    choose(screen.find(label="Plan"), "Pro")
    check(screen.find(label="Send me news"))
    click(screen.find(role="button", name="Sign up"))
    assert signed_up.calls == [["ada@example.com", "Pro", True]]


def test_cannot_sign_up_without_an_email():
    signed_up = calls()
    screen = render(SignUp(on_sign_up=signed_up))
    assert screen.find(role="button", name="Sign up").disabled
    fill(screen.find(label="Email"), "ada@example.com")
    assert not screen.find(role="button", name="Sign up").disabled`}
                />
                <P>
                  A <C>label</C> around a field names it, so <C>find(label=...)</C> finds it, a checkbox too.
                </P>
                <P>
                  <Strong>...a list&apos;s rows, in order?</Strong>
                </P>
                <CodeBlock
                  lang="python"
                  title="components/lists.py (Names)"
                  code={`@component
def Names(names: list):
    return ul([li(name, key=name) for name in sorted(names)])`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_lists.py"
                  code={`def test_lists_names_in_order():
    screen = render(Names(names=["Eggs", "Milk", "Bread"]))
    assert [row.text for row in screen.find_all(role="listitem")] == ["Bread", "Eggs", "Milk"]`}
                />
                <P>
                  <Strong>...a button in one row, and that its row is gone?</Strong>
                </P>
                <P>
                  Find the row, then <C>find</C> inside it: every row has a Remove button, but this row has one. Check
                  something is gone with <C>not screen.has(...)</C>, which answers at once:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/lists.py (Shopping)"
                  code={`@component
def Shopping():
    items, set_items = state(["Milk", "Eggs", "Bread"])
    return ul([
        li(span(item), button("Remove", on_click=lambda: set_items([i for i in items if i != item])), key=item)
        for item in items
    ])`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_lists.py"
                  code={`def test_removes_one_row():
    screen = render(Shopping())
    eggs = screen.find_all(role="listitem")[1]
    click(eggs.find(role="button", name="Remove"))
    assert len(screen.find_all(role="listitem")) == 2
    assert not screen.has(text="Eggs")`}
                />
                <P>
                  <Strong>...text split across elements?</Strong>
                </P>
                <P>
                  An element&apos;s text is the text of everything in it, so the whole sentence and its bold part can each
                  be found:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/lists.py (Total)"
                  code={`@component
def Total(cents: int):
    return p("Total: ", strong(f"\${cents / 100:.2f}"))`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_lists.py"
                  code={`def test_shows_the_total():
    screen = render(Total(cents=400))
    assert screen.find(text="Total: $4.00").tag == "p"
    assert screen.find(text="$4.00").tag == "strong"`}
                />
                <P>
                  <Strong>...something that happens every second?</Strong>
                </P>
                <P>
                  <C>wait(3)</C> moves the page&apos;s clock on three seconds at once, so <C>every(1, ...)</C> runs three
                  times, and the test takes no longer:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/timing.py"
                  code={`from spidder import component, state, every, p


@component
def Countdown(start: int):
    left, set_left = state(start)
    every(1, lambda: set_left(max(left - 1, 0)))
    return p(f"{left} seconds left" if left > 0 else "Time's up", role="timer")`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_timing.py"
                  code={`def test_counts_down_each_second():
    screen = render(Countdown(start=10))
    assert screen.find(role="timer").text == "10 seconds left"
    wait(3)
    assert screen.find(role="timer").text == "7 seconds left"
    wait(7)
    assert screen.find(role="timer").text == "Time's up"`}
                />
                <P>
                  <Strong>...the same thing with several values?</Strong>
                </P>
                <P>
                  A loop, with a <C>render</C> for each value. Each screen finds only in what it rendered, so the
                  countdowns before don&apos;t get in the way:
                </P>
                <CodeBlock
                  lang="python"
                  title="tests/test_timing.py"
                  code={`def test_ends_from_any_start():
    for start in [1, 5, 60]:
        screen = render(Countdown(start=start))
        wait(start)
        assert screen.find(role="timer").text == "Time's up"`}
                />
                <P>
                  <Strong>...shared state?</Strong>
                </P>
                <P>
                  Render the two components that share it. Setting it in one shows in the other, and each test starts
                  with it fresh:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/store.py"
                  code={`from spidder import component, state, span, button

cart, set_cart = state([])


@component
def Badge():
    return span(f"{len(cart)} in cart")


@component
def AddButton(item: str):
    return button(f"Add {item}", on_click=lambda: set_cart(cart + [item]))`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_store.py"
                  code={`from spidder.testing import click, render

from components.store import AddButton, Badge


def test_adding_updates_the_badge():
    badge = render(Badge())
    shop = render(AddButton(item="Tea"))
    click(shop.find(role="button", name="Add Tea"))
    assert badge.find(text="1 in cart").tag == "span"


def test_each_test_starts_with_an_empty_cart():
    badge = render(Badge())
    assert badge.find(text="0 in cart").tag == "span"`}
                />
                <P>
                  <Strong>...a link?</Strong>
                </P>
                <P>
                  Click a link to one of the app&apos;s own pages and check <C>screen.url</C> and the page it shows. For a
                  link to another site, check where it goes with <C>attr(&quot;href&quot;)</C>:
                </P>
                <CodeBlock
                  lang="python"
                  title="components/site.py (App)"
                  code={`@component
def Home():
    return h1("Home")


@component
def People():
    return h1("People")


@component
def App():
    return div(
        nav(a("Home", href="/"), a("People", href="/people"), a("Help", href="https://example.com/help")),
        Router({"/": Home, "/people": People}),
    )`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_site.py"
                  code={`def test_the_nav_opens_people():
    screen = render(App())
    click(screen.find(role="link", name="People"))
    assert screen.url == "/people"
    assert screen.find(role="heading").text == "People"


def test_help_goes_to_the_help_site():
    screen = render(App())
    assert screen.find(role="link", name="Help").attr("href") == "https://example.com/help"`}
                />
                <P>
                  <Strong>...a key press?</Strong>
                </P>
                <CodeBlock
                  lang="python"
                  title="components/site.py (Search)"
                  code={`@component
def Search():
    query, set_query = state("")
    return input(
        value=query,
        aria_label="Search",
        on_input=set_query,
        on_keydown=lambda key: set_query("") if key == "Escape" else None,
    )`}
                />
                <CodeBlock
                  lang="python"
                  title="tests/test_site.py"
                  code={`def test_escape_clears_the_search():
    screen = render(Search())
    field = screen.find(label="Search")
    fill(field, "spiders")
    press(field, "Escape")
    assert field.value == ""`}
                />
                <P>
                  <C>press(field, &quot;Enter&quot;)</C> in a text field sends its form, as in a browser.
                </P>
                <P>
                  <Strong>...in one line?</Strong>
                </P>
                <Table
                  head={["To check", "Write"]}
                  rows={[
                    ["It isn't there", <C key="a">assert not screen.has(text=&quot;Error&quot;)</C>],
                    ["How many there are", <C key="a">assert len(screen.find_all(role=&quot;listitem&quot;)) == 3</C>],
                    ["A button is off", <C key="a">assert screen.find(role=&quot;button&quot;, name=&quot;Save&quot;).disabled</C>],
                    ["A box is ticked", <C key="a">assert screen.find(label=&quot;Send me news&quot;).checked</C>],
                    ["What a field holds", <C key="a">assert screen.find(label=&quot;Email&quot;).value == &quot;&quot;</C>],
                    ["Where the app is", <C key="a">assert screen.url == &quot;/people&quot;</C>],
                    ["Any attribute", <C key="a">assert screen.find(role=&quot;img&quot;).attr(&quot;alt&quot;) == &quot;A dog&quot;</C>],
                  ]}
                />

                <H3 id="running">Running tests</H3>
                <Table
                  head={["Command", "Runs"]}
                  rows={[
                    [<C key="a">spidder test</C>, "Every test file under this folder"],
                    [<C key="a">spidder test tests/test_cart.py</C>, "These files, or the test files in these folders"],
                    [<C key="a">spidder test -k &quot;cart and not empty&quot;</C>, <>The tests whose file or name matches, with <C key="b">and</C>, <C key="c">or</C> and <C key="d">not</C>, as pytest&apos;s <C key="e">-k</C></>],
                    [<C key="a">spidder test --open</C>, "In your own browser: each failing test's page stays on show, and reloading compiles and runs the tests again"],
                    [<C key="a">spidder test --json</C>, "The same, with the results as one line of JSON"],
                    [<C key="a">spidder test --browser firefox</C>, <>In Firefox, or <C key="b">chrome</C>, <C key="c">chromium</C> or <C key="d">edge</C>. <C key="e">SPIDDER_BROWSER</C> names any other program</>],
                  ]}
                />
                <P>
                  Without <C>--browser</C>, it uses the first of Chrome, Chromium, Edge and Firefox it finds, headless.
                  It skips <C>node_modules</C>, <C>dist</C>, <C>build</C>, virtual environments and hidden folders.
                </P>
                <Table
                  head={["Exit status", "Meaning"]}
                  rows={[
                    [<C key="0">0</C>, "Every test passed"],
                    [<C key="1">1</C>, "At least one test failed"],
                    [<C key="2">2</C>, "The tests could not run: a test file that does not compile, or no browser"],
                    [<C key="5">5</C>, "No tests found, as pytest says"],
                  ]}
                />
                <P>
                  GitHub&apos;s Ubuntu, Windows and macOS runners come with Chrome, so a CI step is one line. A whole
                  workflow file is in <A href="/docs/learn/testing-app#ci">Testing your app</A>:
                </P>
                <CodeBlock
                  lang="yaml"
                  title=".github/workflows/test.yml (the step)"
                  code={`- run: pip install spidder && spidder test`}
                />
                <P>
                  <C>--json</C> prints, for each test, its file, name, outcome and time, and for a failure the error,
                  message, line and code:
                </P>
                <CodeBlock
                  lang="javascript"
                  title="spidder test --json"
                  code={`{"browser": "Chrome (headless)", "passed": 0, "failed": 1, "seconds": 0.24, "tests": [
  {"file": "tests/test_todos.py", "name": "test_wrong_count", "outcome": "failed", "ms": 5.1,
   "error": "AssertionError", "message": "assert 1 == 2", "line": 28,
   "code": "assert len(screen.find_all(role=\\"listitem\\")) == 2"}]}`}
                />
                <Callout kind="note" title="Not yet">
                  The test page has no Tailwind CSS, so a class such as <C>hidden</C> does not hide an element from{" "}
                  <C>visible</C>, or from <C>find</C>. To test that something is hidden, hide it with{" "}
                  <C>style=&quot;display: none&quot;</C>, or leave it out of the view with a conditional.
                </Callout>
      </>
    ),
  },
  release: {
    title: "Release builds",
    body: ({ sizes, kb }) => (
      <>
                <P>
                  A release build compiles an app into <Strong>one file</Strong> to ship: the entry file, everything it
                  imports, and only the parts of the runtime they use. <C>spidder build</C> makes one for you, as{" "}
                  <C>dist/app.js</C>. To make only the bundle, with no page or CSS, use <C>--release</C>:
                </P>
                <CodeBlock
                  lang="bash"
                  title="Terminal"
                  code={`spidder app.py --release --out-dir dist/release`}
                />
                <Table
                  head={["", "Development (default)", <C key="a">--release</C>]}
                  rows={[
                    ["Output", <>one <C key="a">.js</C> per <C key="b">.py</C>, plus <C key="c">runtime.js</C></>, "one file"],
                    ["Runtime", "all of it, with comments", "only what the app uses"],
                    ["Readable", "yes, line for line", "one statement per line, no comments"],
                    ["Imports", "real imports between files", "none"],
                  ]}
                />
                <H3>What happens</H3>
                <List ordered>
                  <li>
                    <Strong>Tree-shaking.</Strong> The runtime&apos;s top-level declarations are kept only if the generated
                    code, or something kept, refers to them.
                  </li>
                  <li>
                    <Strong>Leaving out what isn&apos;t used.</Strong> From a file the app imports, such as{" "}
                    <C>spidder.ui</C>, a bundle keeps only the components, helper functions and constants something it
                    ships uses, following calls from one helper to the next and across files. The entry file is kept
                    whole, since the bundle exports it. Before 0.8.2 every helper of a used file was kept.
                  </li>
                  <li>
                    <Strong>Scoping.</Strong> The runtime and each file become a function that runs once and returns its
                    exports, so names never collide between files.
                  </li>
                  <li>
                    <Strong>Minifying.</Strong> Comments and indentation are removed, and nothing else: no renaming, no
                    rewriting. Every line break stays, so statements split exactly as before, and strings, template
                    literals and regular expressions are copied byte for byte.
                  </li>
                </List>
                <P>
                  A bundle imports nothing and exports the entry file&apos;s components plus <C>mount</C>,{" "}
                  <C>signal</C> and <C>effect</C>:
                </P>
                <CodeBlock
                  lang="tsx"
                  title="dist/release/index.html"
                  code={`<script type="module">
  import { mount, App } from "./app.js";
  mount(App, document.getElementById("app"));
</script>`}
                />
                <H3>Sizes</H3>
                <P>The tutorial&apos;s apps, gzipped, measured when this site was built:</P>
                <Table
                  head={["App", "Development", "Release"]}
                  rows={[
                    [<C key="a">counter.py</C>, kb(sizes.counter.development), <Strong key="b">{kb(sizes.counter.release)}</Strong>],
                    [<C key="a">tasks.py</C>, kb(sizes.tasks.development), <Strong key="b">{kb(sizes.tasks.release)}</Strong>],
                    ["habit tracker (3 files)", kb(sizes.tracker.development), <Strong key="b">{kb(sizes.tracker.release)}</Strong>],
                    ["the whole runtime, minified only", kb(sizes.runtime.development), <Strong key="b">{kb(sizes.runtime.release)}</Strong>],
                  ]}
                />
                <Callout kind="warning" title="Give --release its own folder">
                  The one-file form defaults to <C>dist/</C> for both builds, with the same file names. A release build there replaces the
                  development entry module and leaves the old <C>runtime.js</C> and imported modules beside it. Use{" "}
                  <C>--out-dir dist/release</C>.
                </Callout>
                <P>
                  Every browser test in the compiler&apos;s suite runs against both builds and must count the same DOM
                  operations. Each bundle carries its own runtime, which suits one app per page. The tutorial&apos;s{" "}
                  <A href="/docs/learn/release">Shipping a release build</A> chapter covers it step by step.
                </P>
      </>
    ),
  },
  library: {
    title: "Component library",
    body: () => (
      <>
                <P>
                  <C>spidder.ui</C> is a library of {Object.keys(componentDocs).length} components that look good with no styling of your own, light or dark. It is one
                  file of ordinary spidder components, shipped inside the compiler and compiled with your app, so every
                  call is checked like your own components&apos; and a release build keeps only the ones you use, and the helpers they call.
                </P>
                <Callout kind="tip" title="Every component, with live previews">
                  <P>
                    The <A href="/components">Components</A> page shows each one live, with code to copy and every prop&apos;s
                    type and default.
                  </P>
                </Callout>
                <CodeBlock
                  lang="python"
                  code={`from spidder.ui import Button, Card, TextField

Card(
    "Profile",
    TextField(name, on_input=lambda v: set_name(v), label="Name"),
    Button("Save", on_click=lambda: set_saved(True)),
)`}
                />
                <Table
                  head={["Component", "Props", "Notes"]}
                  rows={[
                    [<C key="a">Button</C>, "label, on_click, variant, size, disabled, type, icon, loading, end_icon, expanded, popup, id", <><C key="b">variant</C>: primary, secondary, soft, danger, ghost, beam. <C key="c">size</C>: sm, md, lg</>],
                    [<C key="a">Badge</C>, "label, tone, dot", <><C key="b">tone</C>: slate, green, amber, red, blue, indigo</>],
                    [<C key="a">Avatar</C>, "name, size", "Initials in a circle; the same name always gets the same colour"],
                    [<C key="a">Card</C>, "title, children, description, icon, highlight", <>All optional. <C key="b">highlight</C> sends light round the border</>],
                    [<C key="a">Stack</C>, "children, gap, horizontal, justify", <><C key="b">gap</C>: sm, md, lg. <C key="c">justify</C>: start, center, end, between</>],
                    [<C key="a">Icon</C>, "name, size", "37 icons, drawn in the current text colour"],
                    [<C key="a">TextField</C>, "value, on_input, label, placeholder, type, hint, error, icon, id, autocomplete, on_blur", <><C key="b">on_input</C> receives the text. <C key="c">error</C> turns it red</>],
                    [<C key="a">Checkbox</C>, "checked, on_change, label, description, disabled", <>Clicking anywhere on it toggles it. <C key="b">disabled</C> locks it</>],
                    [<C key="a">Switch</C>, "checked, on_change, label, description, disabled", <>Announced as a switch, with <C key="b">aria-checked</C>. <C key="c">disabled</C> locks it, new in 0.10.0</>],
                    [<C key="a">Select</C>, "value, options, on_change, label", <><C key="b">options</C> is a list of strings</>],
                    [<C key="a">FilePicker</C>, "file, on_change, label, accept, hint, max_size, uploading, progress, error, disabled", <>One file, picked or dropped, checked against <C key="b">accept</C> and <C key="c">max_size</C>. New in 0.8.1; see <A key="d" href="/docs/uploads#pickers">Files and uploads</A></>],
                    [<C key="a">MultiFilePicker</C>, "files, on_change, label, accept, hint, max_size, max_files, view, uploading, progress, error, disabled", <>Several files, as rows or a grid (<C key="b">view=&quot;grid&quot;</C>), with no repeats and <C key="c">max_files</C>. New in 0.8.1</>],
                    [<C key="a">FileThumbnail</C>, "file, size", "A picked file's picture, or a page with its extension. New in 0.8.1"],
                    [<C key="a">Tabs</C>, "tabs, selected, on_select, variant", <>Shows the tabs; you show the content. <C key="b">variant</C>: pills, underline</>],
                    [<C key="a">Dialog</C>, "title, on_close, children, description, size, icon, tone", "Modal. Escape, its × or a click outside run on_close; focus returns to what opened it"],
                    [<C key="a">Menu</C>, "label, items, on_select, align, variant, icon", "A list of actions, driven by the arrow keys, Home, End, Enter and Escape"],
                    [<C key="a">ThemeToggle</C>, "className", <>Turns the page dark and light again, and keeps the visitor&apos;s choice: see <A key="b" href="/docs/dark-mode">Dark mode</A>. New in 0.22.1</>],
                    [<C key="a">Table</C>, "columns, rows, empty, striped, cell", <>Click a header to sort, reverse, then restore. Stable, as Python sorts. Avatar and badge columns. <C key="b">cell</C> puts your own elements in cells; see <A key="c" href="/docs/builders">Props that build elements</A></>],
                    [<C key="a">DataTable</C>, "url, columns, label, search, download, link, page_size, headers", <>Rows that stay on your server, a page at a time, with filters, totals, small charts and its view kept in the link: see <A key="b" href="/docs/server-tables">Tables from your server</A></>],
                    [<C key="a">DataChart</C>, "url, x, y, by, label, horizontal, most, link", <>Bars that your server adds up; pressing one shows its rows in a <C key="b">DataTable</C>: see <A key="c" href="/docs/server-tables#with-charts">Charts and a table together</A>. New in 0.23.8</>],
                    [<C key="a">ChartCell</C>, "column, row", <>A line, bars or progress in a table&apos;s cell, by the column&apos;s <C key="b">chart</C>. New in 0.23.3</>],
                    [<C key="a">Alert</C>, "title, children, tone", <><C key="b">tone</C>: info, success, warning, error</>],
                    [<C key="a">Spinner</C>, "label, size, variant", <>A ring, or bouncing dots with <C key="b">variant=&quot;dots&quot;</C>; screen readers announce the label</>],
                    [<C key="a">Progress</C>, "value, label, tone", "A bar from 0 to 100, with the percentage"],
                    [<C key="a">Skeleton</C>, "width, height, round", "A shimmering placeholder for content still loading"],
                    [<C key="a">Toast</C>, "message, on_close, seconds, tone, title", <>Closes itself after <C key="b">seconds</C> (default 3). <C key="c">tone</C>: info, success, error</>],
                    [<C key="a">AsyncView</C>, "loading, error, children, label, on_retry", <>A Spinner, an Alert or the children: made for <C key="b">fetch</C>&apos;s values. <C key="c">on_retry</C> adds a Try again button</>],
                  ]}
                />
                <Callout kind="note" title="New in 0.4.0">
                  <C>Avatar</C>, <C>Icon</C>, <C>Dialog</C>, <C>Menu</C>, <C>Table</C>, <C>Progress</C> and{" "}
                  <C>Skeleton</C>, every prop after the ones 0.3.0 has (such as <C>icon</C>, <C>loading</C>,{" "}
                  <C>error</C>, <C>description</C>, <C>highlight</C>, <C>on_retry</C> and <C>className</C>), and a new look: an
                  accent you choose (near-black by default), soft layered shadows, tinted icon tiles, dark glass toasts,
                  and short motion that stops when the system asks for reduced motion. Upgrade with{" "}
                  <C>pip install -U spidder</C>.
                </Callout>
                <List>
                  <li>
                    <Strong>Styled with Tailwind.</Strong> <C>spidder dev</C> and <C>spidder build</C> set it up for
                    you; <A href="/docs/styling">Styling</A> explains how.
                  </li>
                  <li>
                    <Strong>Yours to restyle.</Strong> One accent colour for the whole library, and <C>className=</C> on
                    any component; see <A href="/docs/library#customising">below</A>. Every component has a dark look too, for a
                    page that shows dark: see <A href="/docs/dark-mode">Dark mode</A>.
                  </li>
                  <li>
                    <Strong>Accessible by default.</Strong> Visible focus rings, ARIA roles and states on{" "}
                    <C>Switch</C>, <C>Tabs</C>, <C>Alert</C>, <C>Menu</C> and <C>Table</C> (<C>aria-sort</C>), and
                    keyboard support: a <C>Dialog</C> keeps focus inside and gives it back, and a <C>Menu</C> works
                    without a mouse.
                  </li>
                </List>
                <P>
                  The tutorial&apos;s <A href="/docs/learn/library">component library</A> chapter builds a settings page
                  from it.
                </P>
                <H3 id="customising">Customising the library</H3>
                <P>
                  New in 0.4.0. Two settings, neither needing a stylesheet:
                </P>
                <Table
                  head={["To change", "Write", "Where"]}
                  rows={[
                    ["Every component's accent", <C key="a">accent = &quot;blue-600&quot;</C>, <>Under <C key="b">[tool.spidder]</C> in <C key="c">pyproject.toml</C></>],
                    ["One call's look", <C key="a">Button(&quot;Save&quot;, className=&quot;bg-emerald-600 rounded-full&quot;)</C>, "On any component"],
                    ["Your own component, the same way", <C key="a">merge_classes(ours, className)</C>, <>Imported from <C key="b">spidder</C></>],
                  ]}
                />
                <P>
                  The accent colours primary buttons, ticked checkboxes, switches that are on, focus rings, progress bars
                  and the loading dots. The library mixes its lighter, darker and soft shades from it, so one setting
                  changes them all. A value that isn&apos;t a colour is refused: <C>spidder build</C> stops with an
                  error, and <C>spidder dev</C> warns and keeps the default.
                </P>
                <P>
                  <C>className</C> goes on the element you would restyle: the outer element of most components, the
                  text box of a <C>TextField</C> or <C>Select</C>, the panel of a <C>Dialog</C>, the button of a{" "}
                  <C>Menu</C>. Your classes are <Strong>merged</Strong> over the component&apos;s, not just added: where
                  one of yours sets what one of theirs sets, under the same variants, theirs is dropped, so yours win
                  whatever order Tailwind wrote its CSS in.
                </P>
                <CodeBlock
                  lang="python"
                  code={`merge_classes("px-3 py-2 bg-zinc-900 text-white", "p-4 bg-blue-600")
# 'text-white p-4 bg-blue-600': p-4 covers px-3 and py-2, and bg-blue-600 replaces bg-zinc-900

merge_classes("hover:bg-zinc-50 bg-white", "bg-black")
# 'hover:bg-zinc-50 bg-black': hover: is a different variant, so it stays`}
                />
                <P>
                  Merging costs about 2 KB gzipped in a release build, and only an app that restyles something pays
                  it. If no component is given a <C>className</C>, and no component in your entry file takes one (a
                  page can mount those with any props), <C>spidder build</C> compiles each <C>merge_classes</C> to the
                  component&apos;s own classes and leaves the merging out.
                </P>
                <P>
                  Try both live, and see every rule, on the <A href="/components/customise">Components page</A>.
                </P>
      </>
    ),
  },
  expressions: {
    title: "Supported Python",
    body: () => (
      <>
                <P>
                  Everything the compiler accepts in a component today. Anything else is a compile error with a line
                  number.
                </P>
                <Table
                  head={["Category", "Supported"]}
                  rows={[
                    ["Literals", <>strings, f-strings, numbers, <C key="b">True</C>, <C key="f">False</C>, <C key="n">None</C>, lists, dicts, <C key="s">{"{**d}"}</C>, tuples <C key="t">(x, y)</C>, sets <C key="u">{"{1, 2}"}</C></>],
                    ["Arithmetic", <><C key="p">+</C> on strings, numbers and lists. <C key="m">-</C> <C key="t">*</C> <C key="d">/</C> <C key="f">{"//"}</C> <C key="r">%</C> <C key="e">**</C>, unary <C key="n">-</C> and <C key="q">+</C>; <C key="x">*</C> repeats strings and lists</>],
                    ["Comparisons", <><C key="1">==</C> <C key="2">!=</C> <C key="3">&lt;</C> <C key="4">&lt;=</C> <C key="5">&gt;</C> <C key="6">&gt;=</C> <C key="7">in</C>, and chains like <C key="8">0 &lt; n &lt; 10</C>. Lists and tuples compare item by item, and <C key="9">&lt;=</C> on sets is subset</>],
                    ["Set and dict operators", <><C key="a">|</C> <C key="b">&amp;</C> <C key="c">-</C> <C key="d">^</C> on sets; <C key="h">|</C> on two dicts makes a new one, where the second one&apos;s values win (from 0.24.10); <C key="e">|</C> <C key="f">&amp;</C> <C key="g">^</C> on integers work on their bits</>],
                    ["Logic", <><C key="n">not</C>, <C key="a">and</C>, <C key="o">or</C>, <C key="c">a if cond else b</C></>],
                    ["Indexing", <><C key="d">d[&quot;k&quot;]</C>, <C key="x">xs[0]</C>, <C key="y">xs[-1]</C>, <C key="i">xs[i]</C>, <C key="k">d[key]</C>, raising <C key="ke">KeyError</C> and <C key="ie">IndexError</C> as Python does; slices <C key="s">xs[1:3]</C>, <C key="r">s[::-1]</C></>],
                    ["Comprehensions", <>list, dict and set comprehensions with <C key="i">if</C> filters and several <C key="f">for</C> clauses, <C key="n">[x for row in rows for x in row]</C>, and generator expressions, <C key="g">sum(x for x in xs)</C>, which make their whole list at once</>],
                    ["Unpacking", <><C key="a">a, b = b, a</C>, <C key="b">first, *rest = xs</C>, <C key="c">for i, (a, b) in enumerate(pairs)</C>, <C key="d">[*a, *b]</C>, <C key="e">{"{**d}"}</C>, and <C key="f">(n := len(xs))</C> in a helper</>],
                    ["Dict keys", <>strs, and ints, floats, bools, <C key="a">None</C>, tuples, dates, enum members and frozen records: <C key="b">{"{(0, 1): \"start\"}"}</C>, <C key="c">Counter([3, 1, 3])</C>. <C key="d">1</C>, <C key="e">1.0</C> and <C key="f">True</C> are one key; <C key="g">1</C> and <C key="h">&quot;1&quot;</C> are two</>],
                    ["Builtins", <><C key="l">len</C> <C key="li">list</C> <C key="r">reversed</C> <C key="s">sorted</C>, with <C key="sk">key=</C> (a lambda, a builtin such as <C key="kl">len</C>, a <C key="ks">str</C> method or a helper) and <C key="sr">reverse=</C>, stable as in Python. <C key="dm">divmod</C> <C key="pw">pow</C> <C key="ch">chr</C> <C key="od">ord</C> <C key="hx">hex</C> <C key="oc">oct</C> <C key="bn">bin</C> <C key="rp">repr</C> <C key="fm">format</C> <C key="dc">dict</C> <C key="pr">print</C> <C key="hs">hash</C>, <C key="mk">min</C>/<C key="mx">max</C> with <C key="kd">key=</C> and <C key="df">default=</C>. <C key="a">range</C> <C key="b">enumerate</C> <C key="c">zip</C> <C key="d">min</C> <C key="e">max</C> <C key="f">sum</C> <C key="g">abs</C> <C key="h">round</C> <C key="i">str</C> <C key="j">int</C> <C key="k">float</C> <C key="m">bool</C> <C key="n">any</C> <C key="o">all</C> <C key="p">tuple</C> <C key="q">set</C>; <C key="r">map</C> and <C key="s">filter</C> with a lambda, a builtin, a <C key="t">str</C> method, a helper or a <C key="u">@js</C> function (they give lists); <C key="v">isinstance(x, int)</C> and <C key="w">isinstance(x, (list, dict))</C></>],
                    [<>Methods </>, <>strings: <C key="a">upper</C> <C key="b">lower</C> <C key="ca">casefold</C> <C key="sw">swapcase</C> <C key="c">strip</C> <C key="d">lstrip</C> <C key="e">rstrip</C> <C key="f">capitalize</C> <C key="g">title</C> <C key="h">split</C> <C key="rs">rsplit</C> <C key="sl">splitlines</C> <C key="pa">partition</C> <C key="rp">rpartition</C> <C key="i">join</C> <C key="j">replace</C> <C key="rx">removeprefix</C> <C key="rf">removesuffix</C> <C key="k">startswith</C> <C key="l">endswith</C> <C key="m">find</C> <C key="rd">rfind</C> <C key="ix">index</C> <C key="ri">rindex</C> <C key="co">count</C> <C key="ce">center</C> <C key="lj">ljust</C> <C key="rj">rjust</C> <C key="n">zfill</C> <C key="fo">format</C>, and <C key="o">isdigit</C> <C key="dd">isdecimal</C> <C key="nu">isnumeric</C> <C key="al">isalpha</C> <C key="an">isalnum</C> <C key="sp">isspace</C> <C key="up">isupper</C> <C key="lo">islower</C> <C key="it">istitle</C>; lists: <C key="li">index</C> <C key="lc">count</C> <C key="lp">copy</C>; dicts: <C key="p">get</C> <C key="q">keys</C> <C key="r">values</C> <C key="s">items</C> <C key="dp">copy</C> <C key="fk">dict.fromkeys</C>; sets: <C key="t">union</C> <C key="u">intersection</C> <C key="v">difference</C> <C key="w">symmetric_difference</C> <C key="x">issubset</C> <C key="y">issuperset</C> <C key="z">isdisjoint</C></>],
                    [<>Format specs </>, <><C key="a">{"{"}x:.2f{"}"}</C> <C key="b">{"{"}n:05d{"}"}</C> <C key="c">{"{"}x:,{"}"}</C> <C key="d">{"{"}s:&gt;10{"}"}</C> <C key="e">{"{"}x:.1%{"}"}</C> <C key="f">{"{"}x:.3e{"}"}</C> and <C key="g">{"{"}x!r{"}"}</C>: fill, alignment, sign, width, <C key="h">,</C>, precision, types <C key="i">d f e % s</C></>],
                    [<>Top of a file </>, <>constants, helper functions with any statement (<C key="e">match</C>, generators, <C key="f">*args</C> included), classes, <A key="b" href="/docs/shared-state">shared state</A>, <A key="c" href="/docs/javascript"><C key="d">@js</C> functions</A>; see <A key="a" href="/docs/helpers">Helpers and constants</A></>],
                    [<>Component body </>, <>state, requests, computed values worked out with <C key="a">+=</C>, <C key="b">if</C>, <C key="c">for</C>, <C key="d">try</C> and <C key="e">match</C>, and functions of its own; see <A key="f" href="/docs/computed#blocks">Computed values</A></>],
                    ["Records and classes", <><C key="a">@dataclass</C> with typed fields, defaults and <C key="b">field(default_factory=list)</C>; <C key="c">todo.text</C>, <C key="d">replace(todo, done=True)</C>, <C key="e">asdict(todo)</C>, <C key="f">Todo(**row)</C>. Classes with methods, properties, one base class and dunder methods, <C key="g">Enum</C>, <C key="h">TypedDict</C> and error classes: see <A key="i" href="/docs/classes">Classes</A>. A record is never changed in place: <C key="j">replace</C> makes a new one</>],
                    ["Standard library", <><C key="a">math</C>, <C key="b">random</C>, <C key="c">json</C>, <C key="d">datetime</C>, <C key="z">zoneinfo</C>, <C key="t">time</C>, <C key="u">uuid</C>, <C key="e">re</C>, <C key="f">statistics</C> (with <C key="nd">NormalDist</C>), <C key="g">string</C>, <C key="h">itertools</C>, <C key="i">Counter</C>, <C key="j">defaultdict</C>, <C key="dq">deque</C>, <C key="nt">namedtuple</C> and <C key="ntt">NamedTuple</C>, <C key="k">functools.reduce</C> and <C key="pt">partial</C>: see <A key="l" href="/docs/stdlib">Standard library</A>. <C key="m">quote</C>, <C key="n">quote_plus</C> and <C key="o">urlencode</C> from <C key="p">urllib.parse</C>: see <A key="q" href="/docs/pages#url">Text in a URL</A></>],
                    ["Components", <>parameters with defaults and type hints, keyword-only after <C key="k">*</C>, <C key="c">children</C>, callbacks, and <A key="b" href="/docs/builders">props that build elements</A></>],
                  ]}
                />
                <P>
                  Not yet: <C>%</C>-formatting (it raises a <C>TypeError</C> that says to use an f-string), and the class
                  features listed under <A href="/docs/classes">Classes</A>. Format types <C>x</C>, <C>o</C>, <C>b</C> and{" "}
                  <C>g</C> aren&apos;t supported: <C>hex()</C>, <C>oct()</C> and <C>bin()</C> are. An unsupported method
                  lists the ones that are.
                </P>
      </>
    ),
  },
  "python-semantics": {
    title: "Python semantics",
    body: () => (
      <>
                <P>
                  Your code behaves as Python, not as the JavaScript it compiles to. Where the two languages disagree,
                  spidder follows Python:
                </P>
                <Table
                  head={["Python code", "spidder (like Python)", "Plain JavaScript"]}
                  rows={[
                    [<C key="1">not []</C>, <C key="1b">True</C>, <><C key="1c">false</C>: arrays are truthy</>],
                    [<C key="2">[1] == [1]</C>, <C key="2b">True</C>, <><C key="2c">false</C>: compared by reference</>],
                    [<C key="3">[] or &quot;default&quot;</C>, <C key="3b">&quot;default&quot;</C>, <C key="3c">[]</C>],
                    [<C key="4">sorted([10, 9, 100])</C>, <C key="4b">[9, 10, 100]</C>, <><C key="4c">[10, 100, 9]</C>: sorted as text</>],
                    [<C key="5">{'f"{flag}"'}</C>, <C key="5b">True</C>, <C key="5c">true</C>],
                    [<C key="6">{'f"{[\'a\', 1, None]}"'}</C>, <C key="6b">{"['a', 1, None]"}</C>, <C key="6c">a,1,</C>],
                    [<C key="7">xs[-1]</C>, "the last item", <C key="7c">undefined</C>],
                    [<C key="8">[10] &lt; [9]</C>, <C key="8b">False</C>, <><C key="8c">true</C>: compared as text</>],
                    [<C key="9">(1, 2) == [1, 2]</C>, <><C key="9b">False</C>: a tuple is not a list</>, <C key="9c">false</C>],
                    [<C key="10">{"{1, True}"}</C>, <>one item: <C key="10b">1 == True</C></>, "two items in a Set"],
                    [<C key="11">user[&quot;email&quot;]</C>, <>raises <C key="11b">KeyError</C> when it isn&apos;t there</>, <C key="11c">undefined</C>],
                    [<C key="12">{"{1: \"a\"}[1]"}</C>, <><C key="12b">&quot;a&quot;</C>: keys keep their type, and <C key="12c">1</C> isn&apos;t <C key="12d">&quot;1&quot;</C></>, "keys become strings"],
                  ]}
                />
                <P>Arithmetic and formatting follow Python too:</P>
                <Table
                  head={["Python code", "spidder (like Python)", "Plain JavaScript"]}
                  rows={[
                    [<C key="1">-7 // 2</C>, <C key="1b">-4</C>, <><C key="1c">-3</C> with <C key="1d">Math.trunc</C></>],
                    [<C key="2">-7 % 3</C>, <C key="2b">2</C>, <C key="2c">-1</C>],
                    [<C key="3">round(0.125, 2)</C>, <><C key="3b">0.12</C>: ties go to the even digit</>, <><C key="3c">0.13</C> with <C key="3d">toFixed</C></>],
                    [<C key="4">{'f"{0.125:.2f}"'}</C>, <C key="4b">&apos;0.12&apos;</C>, <C key="4c">&apos;0.13&apos;</C>],
                    [<C key="5">&quot;a b &quot;.split()</C>, <C key="5b">[&apos;a&apos;, &apos;b&apos;]</C>, <C key="5c">[&apos;a&apos;, &apos;b&apos;, &apos;&apos;]</C>],
                    [<C key="6">1 / 0</C>, <>raises <C key="6b">ZeroDivisionError</C></>, <C key="6c">Infinity</C>],
                  ]}
                />
                <P>
                  This is checked against CPython itself: a script asks CPython for 437 cases with the awkward inputs, and
                  the runtime, both as written and minified, must give the same value or raise the same exception.{" "}
                  <Strong>874 of 874</Strong> match CPython 3.14. A second check compiles whole helper functions, with
                  loops, errors, tuples, sets, classes, <C>match</C> and generators, and runs 335 calls in both:{" "}
                  <Strong>670 of 670</Strong> match.
                </P>
                <P>
                  One difference remains: JavaScript has one number type, so a whole float shows its <C>.0</C> only where
                  the compiler can tell from the code that it is a float. <C>str(8 / 2)</C> is <C>&apos;4.0&apos;</C>, as
                  in Python, and so is a float literal, <C>float()</C>, <C>math</C>&apos;s float functions, arithmetic with
                  a float, and a constant, helper local or state that only holds floats. A parameter, a value from a
                  server, or a float inside a list shows as an int: <C>str([1.0])</C> is <C>&apos;[1]&apos;</C>. Format it
                  with <C>{'f"{x:.1f}"'}</C> when the decimal point must show. Integers beyond 2<sup>53</sup> lose
                  precision.
                </P>
                <P>
                  Where JavaScript already agrees, as for booleans, numbers and strings, the compiler emits plain
                  JavaScript and skips the helpers, so the output stays fast and readable.
                </P>
      </>
    ),
  },
  stdlib: {
    title: "Python's standard library",
    body: () => (
      <>
                <P>
                  These of Python&apos;s modules compile, in components, helpers and constants, by any kind of import:{" "}
                  <C>import math</C>, <C>import math as m</C> or <C>from math import sqrt</C>. Ten came in 0.17.0;{" "}
                  <C>zoneinfo</C>, <C>time</C>, <C>uuid</C>, <C>deque</C>, named tuples, <C>NormalDist</C> and{" "}
                  <C>partial</C> came in 0.19.0.
                </P>
                <CodeBlock
                  lang="python"
                  code={`import json
import re
from collections import Counter
from datetime import date, timedelta
from statistics import mean


def summary(text):
    words = re.findall(r"[a-z']+", text.lower())
    top = Counter(words).most_common(3)
    return json.dumps({"top": top, "average length": mean([len(w) for w in words])})


@component
def Diary():
    day, set_day = state(date.today())
    return div(
        p(f"{day:%A %d %B}"),
        button("Next day", on_click=lambda: set_day(day + timedelta(days=1))),
    )`}
                />
                <Table
                  head={["Module", "What compiles", "Cases checked"]}
                  rows={[
                    [<A key="a" href="#math"><C>math</C></A>, "45 functions and pi, e, tau, inf, nan", "262"],
                    [<A key="a" href="#random"><C>random</C></A>, <>CPython&apos;s own generator, so a seed gives the same numbers</>, "88"],
                    [<A key="a" href="#json"><C>json</C></A>, <><C key="a">dumps</C> and <C key="b">loads</C>, CPython&apos;s output and errors</>, "95"],
                    [<A key="a" href="#datetime"><C>datetime</C></A>, <><C key="a">date</C>, <C key="b">datetime</C>, <C key="c">time</C>, <C key="d">timedelta</C>, <C key="e">timezone</C></>, "154"],
                    [<A key="a" href="#zoneinfo"><C>zoneinfo</C>, <C>time</C>, <C>uuid</C></A>, <>named time zones with summer time; clocks; random and name-based ids</>, "52"],
                    [<A key="a" href="#collections"><C>collections</C></A>, <><C key="a">Counter</C> and <C key="b">defaultdict</C></>, "37"],
                    [<A key="a" href="#deque"><C>deque</C>, named tuples, <C>partial</C></A>, <>a list with two ends; tuples with named fields; a function with arguments filled in</>, "25"],
                    [<A key="a" href="#itertools"><C>itertools</C>, <C>functools</C></A>, <>17 tools and <C key="a">reduce</C></>, "64"],
                    [<A key="a" href="#statistics"><C>statistics</C>, <C>string</C></A>, <>averages, spread, correlation, <C key="a">NormalDist</C>; the character sets</>, "104"],
                    [<A key="a" href="#re"><C>re</C></A>, "regular expressions, matching what Python matches", "187"],
                  ]}
                />
                <P>
                  Each case is run in CPython 3.14 and in the browser, and must give the same value, or raise the same
                  error with the same message. That is 1,068 cases, run on both the development and the release runtime.
                  Since 0.7.0, <C>quote</C>, <C>quote_plus</C> and <C>urlencode</C> from <C>urllib.parse</C> compile too:
                  see <A href="/docs/pages#url">Text in a URL</A>.
                </P>
                <Callout kind="note" title="Only what you call">
                  An app that imports none of these ships none of them, and one that does ships only the functions it
                  calls. Their checks inside <C>+</C>, <C>==</C> and <C>str()</C> are left out of an app that doesn&apos;t
                  use dates, counters, JSON, statistics or patterns, so those apps are no bigger for them. Of a{" "}
                  <C>date</C>, <C>Counter</C> or pattern, an app ships only the methods it calls, and an app that uses
                  only dates ships no <C>datetime</C>, <C>time</C> or <C>timezone</C>.
                </Callout>
                <P>
                  Two rules hold everywhere in spidder, and so here too: a whole float shows its <C>.0</C> only where the
                  compiler can tell it is a float (<C>json.dumps(x)</C> of a float parameter <C>x</C> that is{" "}
                  <C>1.0</C> writes <C>1</C>; see <A href="/docs/python-semantics">Python semantics</A>), and ints past 2**53
                  aren&apos;t exact (<C>factorial(25)</C> shows as{" "}
                  <C>1.5511210043330986e+25</C>). A function or module that doesn&apos;t compile is a compile error, and
                  for a module spidder knows it lists what does.
                </P>

                <H3 id="math">math</H3>
                <CodeBlock
                  lang="python"
                  code={`import math
from math import pi


def disc(r):
    return f"{pi * r ** 2:.2f} cm², {math.ceil(2 * pi * r)} cm round"`}
                />
                <Table
                  head={["Kind", "Names"]}
                  rows={[
                    ["Rounding and signs", <C key="a">ceil floor trunc fabs copysign fmod isclose isfinite isinf isnan</C>],
                    ["Whole numbers", <C key="a">gcd lcm factorial comb perm isqrt prod</C>],
                    ["Roots, powers, logarithms", <C key="a">sqrt cbrt exp exp2 expm1 log log2 log10 log1p pow</C>],
                    ["Sums", <><C key="a">fsum</C>, the exact sum of floats, rounded once</>],
                    ["Angles and distances", <C key="a">sin cos tan asin acos atan atan2 sinh cosh tanh asinh acosh atanh degrees radians hypot dist</C>],
                    ["Values", <C key="a">pi e tau inf nan</C>],
                  ]}
                />
                <List>
                  <li>
                    <Strong>CPython&apos;s errors:</Strong> <C>math.sqrt(-1)</C> raises{" "}
                    <C>ValueError: expected a nonnegative input, got -1.0</C>.
                  </li>
                  <li>
                    <Strong>A logarithm, root or sine may differ in its last binary digit.</Strong> The browser has its own
                    maths library: <C>math.log(81, 3)</C> is <C>4.000000000000001</C> in the browser and <C>4.0</C> in
                    CPython. Round, or compare with <C>math.isclose</C> rather than <C>==</C>.
                  </li>
                  <li>
                    <Strong>Not compiled yet:</Strong> <C>gamma</C>, <C>erf</C> and the rest of the module.
                  </li>
                </List>

                <H3 id="random">random</H3>
                <CodeBlock
                  lang="python"
                  code={`import random
from random import randint


def deal(cards):
    mine = list(cards)
    random.shuffle(mine)
    return mine[:5]


button("Roll", on_click=lambda: set_roll(randint(1, 6)))`}
                />
                <P>
                  <C>random</C>, <C>uniform</C>, <C>randint</C>, <C>randrange</C>, <C>choice</C>, <C>choices</C> (with{" "}
                  <C>weights=</C>, <C>cum_weights=</C> and <C>k=</C>), <C>sample</C> (with <C>counts=</C>),{" "}
                  <C>shuffle</C>, <C>seed</C> and <C>getrandbits</C>. It is CPython&apos;s generator, seeded the same way,
                  so after <C>random.seed(42)</C> every call gives what CPython gives. Unseeded, the numbers come from the
                  browser&apos;s crypto randomness.
                </P>
                <List>
                  <li>
                    <Strong>
                      <C>shuffle(x)</C> changes the list itself,
                    </Strong>{" "}
                    so a helper does it, on a list it made. On a component&apos;s state it is a compile error, which
                    suggests <C>random.sample(items, len(items))</C> for a shuffled copy.
                  </li>
                  <li>
                    <Strong>
                      <C>seed()</C> takes an int or <C>None</C>.
                    </Strong>{" "}
                    Text or a fractional float raises <C>TypeError</C>, where CPython accepts them.
                  </li>
                  <li>
                    <Strong>One generator for the whole page,</Strong> as CPython has one for the whole program.
                  </li>
                </List>

                <H3 id="json">json</H3>
                <CodeBlock
                  lang="python"
                  code={`import json


def settings(text):
    try:
        saved = json.loads(text)
    except json.JSONDecodeError:
        saved = {}
    return {"theme": saved.get("theme", "light")}


p(json.dumps(order, indent=2, sort_keys=True))`}
                />
                <P>
                  <C>json.dumps</C> takes <C>indent=</C>, <C>sort_keys=</C>, <C>separators=</C>, <C>ensure_ascii=</C>,{" "}
                  <C>allow_nan=</C> and <C>skipkeys=</C>, and writes what CPython writes: its spacing, <C>\u00e9</C> for{" "}
                  <C>é</C>, <C>Infinity</C> and <C>NaN</C>, and its errors. <C>json.loads</C> reads what CPython reads,
                  and raises its <C>JSONDecodeError</C> with the same message, line, column and character:{" "}
                  <C>Expecting &apos;,&apos; delimiter: line 3 column 5 (char 14)</C>. It is a <C>ValueError</C>, so{" "}
                  <C>except ValueError</C> catches it too. A key named <C>__proto__</C> is an ordinary key.
                </P>
                <List>
                  <li>
                    <Strong>Not JavaScript&apos;s JSON,</Strong> which spaces, escapes and fails differently.
                  </li>
                  <li>
                    <Strong>
                      Not compiled: <C>default=</C>, <C>cls=</C>, <C>dump</C> and <C>load</C>.
                    </Strong>{" "}
                    A page has no files. Turn a record into a dict first, with <C>asdict()</C>.
                  </li>
                </List>

                <H3 id="datetime">datetime</H3>
                <CodeBlock
                  lang="python"
                  code={`from datetime import date, datetime, timedelta, timezone

LAUNCH = date(2027, 2, 2)


def countdown(today):
    left = LAUNCH - today
    return f"{left.days} days, on {LAUNCH:%a %d %b}"


p(datetime.now(timezone.utc).isoformat(timespec="seconds"))`}
                />
                <Table
                  head={["", ""]}
                  rows={[
                    ["Making them", <><C key="a">date(2024, 1, 31)</C>, <C key="b">datetime(2024, 1, 31, 10, 30, tzinfo=timezone.utc)</C>, <C key="c">time(10, 30)</C>, <C key="d">timedelta(days=1, hours=2)</C>, <C key="e">timezone(timedelta(hours=5, minutes=30))</C></>],
                    ["From now and from text", <><C key="a">date.today()</C>, <C key="b">datetime.now(tz)</C>, <C key="c">fromisoformat()</C>, <C key="d">datetime.strptime(text, &quot;%d/%m/%Y&quot;)</C>, <C key="e">fromtimestamp()</C>, <C key="f">datetime.combine()</C></>],
                    ["Arithmetic", <><C key="a">day + timedelta(days=7)</C>, <C key="b">later - earlier</C>, timedeltas added, scaled, divided and negated</>],
                    ["Comparing", <><C key="a">&lt;</C>, <C key="b">==</C>, <C key="c">sorted()</C>, <C key="d">min()</C>, <C key="e">max()</C>, and dates in sets</>],
                    ["Reading", <><C key="a">.year</C> to <C key="b">.microsecond</C>, <C key="c">.days</C>, <C key="d">weekday()</C>, <C key="e">total_seconds()</C>, <C key="f">timestamp()</C></>],
                    ["Writing", <><C key="a">str()</C>, <C key="b">isoformat()</C>, <C key="c">strftime(&quot;%A %d %B&quot;)</C>, <C key="d">{"f\"{day:%d %b}\""}</C>, <C key="e">ctime()</C></>],
                    ["Changing", <><C key="a">replace(day=1)</C>, <C key="b">astimezone(tz)</C>, <C key="c">.date()</C>, <C key="d">.time()</C></>],
                  ]}
                />
                <P>
                  CPython&apos;s errors: <C>date(2023, 2, 30)</C> raises{" "}
                  <C>ValueError: day 30 must be in range 1..28 for month 2 in year 2023</C>.
                </P>
                <List>
                  <li>
                    <Strong>Local time is the browser&apos;s:</Strong> <C>date.today()</C> and <C>datetime.now()</C> use
                    the visitor&apos;s clock and timezone, to the millisecond.
                  </li>
                  <li>
                    <Strong>A timezone is a fixed offset,</Strong> as CPython&apos;s <C>timezone</C> is. There is no{" "}
                    <C>zoneinfo</C>, so no named zones such as <C>Asia/Kolkata</C>.
                  </li>
                  <li>
                    <Strong>Not compiled yet:</Strong> <C>isinstance(x, date)</C>, <C>isocalendar()</C>,{" "}
                    <C>timetuple()</C>, dates as dict keys, and <C>%U</C>, <C>%W</C>, <C>%G</C>, <C>%V</C> in{" "}
                    <C>strptime()</C>.
                  </li>
                </List>

                <H3 id="zoneinfo">zoneinfo, time and uuid</H3>
                <CodeBlock
                  lang="python"
                  code={`import time
import uuid
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

CITIES = ["America/New_York", "Europe/Paris", "Asia/Kolkata"]


def meeting(start):
    return [f"{city}: {start.astimezone(ZoneInfo(city)):%H:%M %Z}" for city in CITIES]


meeting(datetime(2025, 3, 14, 15, tzinfo=timezone.utc))
# ['America/New_York: 11:00 EDT', 'Europe/Paris: 16:00 CET', 'Asia/Kolkata: 20:30 IST']

order_id = str(uuid.uuid4())
started = time.perf_counter()`}
                />
                <P>
                  <C>ZoneInfo(&quot;Europe/Paris&quot;)</C> is a zone of the IANA database, as in CPython: a datetime in it
                  has the zone&apos;s offset at that moment, summer time included, so <C>astimezone()</C>,{" "}
                  <C>utcoffset()</C>, <C>dst()</C>, <C>tzname()</C>, <C>isoformat()</C>, <C>%z</C> and <C>%Z</C> give
                  CPython&apos;s answers. A time in an hour the clocks skip or repeat takes the offset its <C>fold</C>{" "}
                  picks. An unknown key raises <C>ZoneInfoNotFoundError</C>, a <C>KeyError</C>.
                </P>
                <P>
                  From <C>time</C>: <C>time()</C>, <C>monotonic()</C>, <C>perf_counter()</C>,{" "}
                  <C>monotonic_ns()</C>, <C>perf_counter_ns()</C> and <C>strftime()</C>. From <C>uuid</C>:{" "}
                  <C>UUID(text)</C>, <C>uuid4()</C>, <C>uuid5(namespace, name)</C> and the four namespaces. A UUID
                  prints, compares and hashes as CPython&apos;s, and has <C>.hex</C>, <C>.version</C> and <C>.urn</C>.
                </P>
                <List>
                  <li>
                    <Strong>Offsets and names are the browser&apos;s:</Strong> a zone whose rules changed recently gives
                    the old offset in an old browser, as it does on an old machine. A release ships <C>zoneinfo</C> only to
                    an app that uses it: about 3.3 KB gzipped, and about 2.7 KB more for one that shows a zone&apos;s
                    name.
                  </li>
                  <li>
                    <Strong>
                      <C>time.sleep()</C> isn&apos;t compiled:
                    </Strong>{" "}
                    it would freeze the page. Use <C>after(seconds, fn)</C> (see{" "}
                    <A href="/docs/lifetime">Lifetime</A>).
                  </li>
                  <li>
                    <Strong>Not compiled yet:</Strong> <C>time_ns()</C>, <C>localtime()</C>, <C>gmtime()</C>,{" "}
                    <C>uuid1()</C> and <C>uuid3()</C>, each refused at its line. A UUID&apos;s <C>.int</C>,{" "}
                    <C>.bytes</C> and <C>.fields</C> aren&apos;t there yet: reading one raises{" "}
                    <C>AttributeError</C>.
                  </li>
                </List>

                <H3 id="collections">Counter and defaultdict</H3>
                <CodeBlock
                  lang="python"
                  code={`from collections import Counter, defaultdict


def top_words(text):
    return Counter(text.lower().split()).most_common(3)   # [('the', 4), ('cat', 2), ('sat', 1)]


def tally(votes):
    seen = defaultdict(int)
    for vote in votes:
        seen[vote] += 1
    return seen`}
                />
                <P>
                  Both are dicts, so <C>for</C>, <C>in</C>, <C>len()</C>, <C>.items()</C> and <C>json.dumps()</C> work
                  on them. A <C>Counter</C> gives <C>0</C> for a key it lacks, and has <C>most_common()</C>,{" "}
                  <C>total()</C>, <C>elements()</C>, <C>update()</C>, <C>subtract()</C>, and <C>+</C>, <C>-</C>,{" "}
                  <C>|</C>, <C>&amp;</C> between counters. A <C>defaultdict(list)</C> gives a missing key a new{" "}
                  <C>[]</C> and keeps it.
                </P>
                <List>
                  <li>
                    <Strong>Keys keep their type,</Strong> from 0.19.0: <C>Counter([3, 1, 3])</C> counts <C>3</C> and{" "}
                    <C>1</C>, not <C>&apos;3&apos;</C> and <C>&apos;1&apos;</C>.
                  </li>
                  <li>
                    <Strong>The factory is a type:</Strong> <C>defaultdict(list)</C>, not{" "}
                    <C>defaultdict(lambda: [])</C>.
                  </li>
                  <li>
                    <Strong>Not compiled yet:</Strong> <C>OrderedDict</C> and <C>ChainMap</C>. A dict keeps its order.
                  </li>
                </List>

                <H3 id="deque">deque and named tuples</H3>
                <CodeBlock
                  lang="python"
                  code={`from collections import deque, namedtuple
from typing import NamedTuple


def reachable(edges, start):
    seen = [start]
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for after in edges.get(node, []):
            if after not in seen:
                seen.append(after)
                queue.append(after)
    return seen


Card = namedtuple("Card", "rank suit")


class Point(NamedTuple):
    x: float
    y: float = 0.0

    def moved(self, dx):
        return self._replace(x=self.x + dx)`}
                />
                <P>
                  A <C>deque</C> is a list that also adds and takes at its left end: <C>append</C>, <C>appendleft</C>,{" "}
                  <C>extend</C>, <C>extendleft</C>, <C>pop</C>, <C>popleft</C>, <C>insert</C>, <C>remove</C>,{" "}
                  <C>rotate</C>, <C>reverse</C>, <C>clear</C>, <C>count</C>, <C>index</C> and <C>copy</C>, with{" "}
                  <C>maxlen</C>: a full deque drops from the other end. A helper changes only a deque it made, as with a
                  list.
                </P>
                <P>
                  <C>namedtuple</C> and <C>NamedTuple</C> make a class whose values are tuples too: fields by name and by
                  position, unpacking, <C>len</C>, <C>==</C> and <C>&lt;</C> with each other and with plain tuples, a hash,{" "}
                  <C>_replace()</C>, <C>_asdict()</C>, <C>_make()</C> and <C>_fields</C>. A <C>NamedTuple</C> class may
                  have defaults and methods. <C>namedtuple()</C> is called at the top of the file.
                </P>
                <List>
                  <li>
                    <Strong>Taking at the left moves the rest:</Strong> a deque is an array here, so{" "}
                    <C>appendleft</C> and <C>popleft</C> are fast at the sizes a page holds, but not the constant time
                    CPython&apos;s take. A deque can also be sliced, giving a list, where CPython raises.
                  </li>
                  <li>
                    <Strong>
                      <C>(1, 2) == p</C> is <C>False</C>
                    </Strong>{" "}
                    when the plain tuple is on the left, where <C>p == (1, 2)</C> is <C>True</C>, as in CPython. As dict
                    keys, a named tuple and the plain tuple equal to it are two keys, where CPython&apos;s are one.
                  </li>
                  <li>
                    <Strong>Not compiled:</Strong> <C>rename=</C> and <C>module=</C>, and a class that inherits from a
                    named tuple.
                  </li>
                </List>

                <H3 id="itertools">itertools and functools.reduce</H3>
                <CodeBlock
                  lang="python"
                  code={`from functools import reduce
from itertools import accumulate, batched, combinations, groupby

pairings = [f"{a} & {b}" for a, b in combinations(people, 2)]
days = list(batched(pairings, 2))
best = list(accumulate(scores, max))   # the best so far, at each point
total = reduce(lambda acc, order: acc + order["qty"], orders, 0)`}
                />
                <P>
                  <C>chain</C> (and <C>chain.from_iterable</C>), <C>accumulate</C>, <C>groupby</C>,{" "}
                  <C>combinations</C>, <C>combinations_with_replacement</C>, <C>permutations</C>, <C>product</C>,{" "}
                  <C>islice</C>, <C>zip_longest</C>, <C>pairwise</C>, <C>batched</C>, <C>compress</C>,{" "}
                  <C>takewhile</C>, <C>dropwhile</C>, <C>filterfalse</C>, <C>repeat(x, times)</C> and{" "}
                  <C>functools.reduce</C>, with CPython&apos;s items in CPython&apos;s order. A function argument is a
                  lambda, a builtin such as <C>len</C> or <C>max</C>, or a helper of the app.
                </P>
                <List>
                  <li>
                    <Strong>They give lists,</Strong> as <C>map</C> and <C>filter</C> do in spidder, so <C>len()</C> and
                    indexing work on them too.
                  </li>
                  <li>
                    <Strong>
                      <C>count()</C> and <C>cycle()</C> aren&apos;t compiled:
                    </Strong>{" "}
                    they never end. Use <C>range()</C> or <C>repeat(x, times)</C>.
                  </li>
                  <li>
                    <Strong>Not compiled yet:</Strong> <C>starmap</C>, <C>tee</C>, <C>operator</C>, <C>lru_cache</C> and{" "}
                    <C>cmp_to_key</C>.
                  </li>
                </List>

                <H3 id="partial">functools.partial</H3>
                <CodeBlock
                  lang="python"
                  code={`from functools import partial


def power(base, exponent):
    return base ** exponent


def squares(numbers):
    return list(map(partial(power, exponent=2), numbers))


button("Clear", on_click=partial(set_query, ""))`}
                />
                <P>
                  <C>partial(f, ...)</C> is read as the lambda it stands for: <C>partial(power, exponent=2)</C> is{" "}
                  <C>lambda base: power(base, exponent=2)</C>, and <C>partial(set_query, &quot;&quot;)</C> is{" "}
                  <C>lambda: set_query(&quot;&quot;)</C>. So it goes wherever a lambda goes, a handler, a callback, a{" "}
                  <C>key=</C> or <C>map()</C>&apos;s function, and costs what the lambda costs. <C>f</C> is a function the
                  file defines, a setter, or a callback prop typed <C>Callable</C>.
                </P>
                <List>
                  <li>
                    <Strong>Its arguments are read when it is called,</Strong> as a lambda&apos;s are. CPython reads them
                    once, when <C>partial()</C> runs.
                  </li>
                  <li>
                    <Strong>For a builtin, write the lambda:</Strong> <C>partial(int, base=2)</C> is{" "}
                    <C>lambda text: int(text, 2)</C>.
                  </li>
                </List>

                <H3 id="statistics">statistics and string</H3>
                <CodeBlock
                  lang="python"
                  code={`import string
from statistics import mean, median, stdev


def report(scores):
    return f"mean {mean(scores):.1f}, median {median(scores)}, spread {stdev(scores):.2f}"


def strong(password):
    return any([c in string.punctuation for c in password]) and len(password) >= 12`}
                />
                <P>
                  <C>mean</C>, <C>fmean</C>, <C>geometric_mean</C>, <C>harmonic_mean</C>, <C>median</C> and its{" "}
                  <C>_low</C>, <C>_high</C> and <C>_grouped</C> forms, <C>mode</C>, <C>multimode</C>, <C>variance</C>,{" "}
                  <C>pvariance</C>, <C>stdev</C>, <C>pstdev</C>, <C>quantiles</C>, <C>covariance</C>,{" "}
                  <C>correlation</C>, <C>linear_regression</C> and <C>StatisticsError</C>. They work as CPython&apos;s
                  do, in exact fractions rounded once, so <C>mean([0.1, 0.2, 0.3])</C> is <C>0.2</C>. From{" "}
                  <C>string</C>: <C>ascii_letters</C>, <C>ascii_lowercase</C>, <C>ascii_uppercase</C>, <C>digits</C>,{" "}
                  <C>hexdigits</C>, <C>octdigits</C>, <C>punctuation</C>, <C>whitespace</C>, <C>printable</C> and{" "}
                  <C>capwords()</C>.
                </P>
                <P>
                  <C>NormalDist(mu, sigma)</C> and <C>NormalDist.from_samples(data)</C> work too, from 0.19.0:{" "}
                  <C>.mean</C>, <C>.median</C>, <C>.mode</C>, <C>.stdev</C>, <C>.variance</C>, <C>pdf()</C>,{" "}
                  <C>cdf()</C>, <C>inv_cdf()</C>, <C>zscore()</C>, <C>quantiles()</C>, <C>overlap()</C>,{" "}
                  <C>samples(n, seed=...)</C> (CPython&apos;s numbers for a seed), arithmetic with a number or another
                  distribution, <C>==</C> and <C>repr()</C>.
                </P>
                <List>
                  <li>
                    <Strong>
                      <C>linear_regression</C> gives a tuple:
                    </Strong>{" "}
                    <C>slope, intercept = linear_regression(x, y)</C>, not a named tuple with <C>.slope</C>.
                  </li>
                  <li>
                    <Strong>The last binary digit can differ</Strong> for <C>geometric_mean</C>, and for{" "}
                    <C>NormalDist</C> far in the tails of <C>cdf()</C>: the browser&apos;s maths library isn&apos;t the C
                    one.
                  </li>
                  <li>
                    <Strong>Not compiled yet:</Strong> <C>kde</C>, <C>string.Template</C> and <C>string.Formatter</C>.
                  </li>
                </List>

                <H3 id="re">re</H3>
                <CodeBlock
                  lang="python"
                  code={`import re

EMAIL = re.compile(r"(?P<user>[\\w.+-]+)@(?P<host>[\\w-]+(\\.[\\w-]+)+)")


def slugify(title):
    return "-".join(re.findall(r"[a-z0-9]+", title.lower()))


def who(text):
    m = EMAIL.search(text)
    return f"{m['user']} at {m.group('host')}" if m else "nobody"


re.sub(r"\\b(\\w)", lambda m: m.group(1).upper(), "hello world")   # 'Hello World'`}
                />
                <P>
                  <C>search</C>, <C>match</C>, <C>fullmatch</C>, <C>findall</C>, <C>finditer</C>, <C>sub</C> and{" "}
                  <C>subn</C> (with <C>{"\\1"}</C>, <C>{"\\g<name>"}</C> or a function of the match), <C>split</C>,{" "}
                  <C>escape</C> and <C>compile</C>; a match&apos;s <C>group()</C>, <C>groups()</C>,{" "}
                  <C>groupdict()</C>, <C>span()</C>, <C>m[1]</C> and <C>m[&quot;name&quot;]</C>; the flags, and{" "}
                  <C>re.error</C> in <C>except</C>.
                </P>
                <P>
                  A pattern is read as CPython reads it, with CPython&apos;s errors at their positions, then becomes a
                  JavaScript regex that matches what Python&apos;s does: <C>{"\\d"}</C>, <C>{"\\w"}</C> and{" "}
                  <C>{"\\b"}</C> follow Unicode, <C>$</C> also matches before a last newline, <C>.</C> matches{" "}
                  <C>{"\\r"}</C>, and positions count characters, so an emoji doesn&apos;t shift them.
                </P>
                <List>
                  <li>
                    <Strong>What JavaScript can&apos;t match is a clear error:</Strong> atomic groups <C>(?&gt;...)</C>,
                    possessive repeats <C>a*+</C>, conditionals, <C>{"\\N{name}"}</C>, and IGNORECASE for part of a
                    pattern, <C>(?i:...)</C>. For all of it, <C>(?i)</C> or <C>re.IGNORECASE</C> work.
                  </li>
                  <li>
                    <Strong>
                      <C>finditer</C> gives a list,
                    </Strong>{" "}
                    and a flag shows as its number: <C>str(re.I)</C> is <C>2</C>.
                  </li>
                </List>
      </>
    ),
  },
  errors: {
    title: "Compiler errors",
    body: ({ errors }) => (
      <>
                <P>
                  Every rejection names the file, line and column, points at the code, and usually suggests the fix. These
                  are real compiler outputs, captured when this site was built:
                </P>
                <div className="my-6">
                  <ErrorTerminal errors={errors} />
                </div>
                <Table
                  head={["You wrote", "Do this instead"]}
                  rows={[
                    ["A name that isn't defined", <>Fix the spelling, or declare it with <C key="s">state(...)</C></>],
                    [<><C key="a">todos.append(x)</C> or another in-place change</>, <>Build a new value: <C key="b">set_todos(todos + [x])</C></>],
                    [<>An <C key="c">if</C> statement in the body</>, <>Use an expression: <C key="d">a() if ok else b()</C></>],
                    [<>An assignment other than <C key="e">state(...)</C></>, "Write the expression inline, or move it to a helper function"],
                    [<>An <C key="i">if</C> or loop in a helper</>, <>Use <C key="j">a if test else b</C> and comprehensions</>],
                    ["An unknown element or attribute", <>Use one from <A key="l" href="/docs/elements">the supported lists</A></>],
                    ["A prop the component doesn't have", "The error lists the parameters it does take"],
                    ["Two files that import each other", "Move what they share into a third file"],
                    [<>Elements passed to a prop other than <C key="g">children</C></>, <>Rename that parameter <C key="h">children</C></>],
                  ]}
                />
      </>
    ),
  },
  check: {
    title: "Checking an app",
    body: () => (
      <>
                <P>
                  <C>spidder check</C> reports every error and warning in your app, and in every file it imports,
                  without building anything. A build stops at the first error; a check carries on, reporting an error in
                  each component and helper function, and goes on to the files that import one with an error. It writes
                  nothing and makes no CSS, so it takes a fraction of a second. From 0.10.0.
                </P>
                <CodeBlock
                  lang="bash"
                  title="Terminal"
                  code={`$ spidder check
error: \`coutn\` is not defined in this component
  --> app.py:7:22
  |
7 |     return button(f"{coutn}", on_click=lambda: set_count(count + 1))
  |                      ^

error: unsupported expression in a view: a generator expression (use a list comprehension)
  --> parts.py:4:16
  |
4 |     return sum(item for item in items)
  |                ^

Checked 2 files: 2 errors.`}
                />
                <P>
                  Here <C>spidder build</C> would have reported only the error in <C>parts.py</C>, the file it compiles
                  first. Some errors do stop a file&apos;s check: a syntax error, an import or signature that is wrong, or a
                  constant at the top of the file. What comes after them would be checked against something wrong, so it
                  is checked once they are fixed.
                </P>
                <H3>Which files</H3>
                <P>
                  With no file named, it checks the app&apos;s entry file (<C>entry</C> under <C>[tool.spidder]</C>,
                  else <C>app.py</C>) and every file it imports, as a build would. Name files to check only those and
                  what they import: <C>spidder check components/card.py</C>. A file is checked as part of the app whose{" "}
                  <C>pyproject.toml</C> is above it, so <C>from components.badge import Badge</C> means what it means
                  when the app is built, and a file of helper functions needs no component of its own. A file that
                  nothing imports is not part of the build, so it is checked only if you name it.
                </P>
                <H3 id="warnings">Warnings</H3>
                <P>
                  A warning is code that builds and runs, but probably not as you meant. <C>spidder build</C> and{" "}
                  <C>spidder dev</C> print them too, and still build.
                </P>
                <Table
                  head={["Warning", "Why"]}
                  rows={[
                    [<>A misspelled class name, <C key="a">bg-bleu-500</C></>, <>Tailwind has no such class, so it gives no style, and nothing on the page says why. The warning names the class that was meant, <C key="b">bg-blue-500</C>, and your editor can put it right. A name with a <C key="c">:</C> that gives no style, such as <C key="d">dm:h-12</C>, gets it too. Names of your own, such as <C key="e">row</C> or <C key="f">btn-primary</C>, don&apos;t. From 0.24.7</>],
                    [<>A misspelled name in <C key="a">{"style={...}"}</C>, <C key="b">&quot;colr&quot;</C></>, <>CSS has no such property, so a browser leaves it out and says nothing. The warning names the one that was meant, <C key="c">&quot;color&quot;</C>, and your editor can put it right. Names that start with <C key="d">-</C>, such as your own <C key="e">&quot;--gap&quot;</C>, don&apos;t get it. From 0.24.9</>],
                    [<>A page that starts with the wrong component: <C key="a">App</C>, and <C key="b">Field</C> below it</>, <>The page starts with the last component in the app&apos;s file, so this one shows only a <C key="c">Field</C>, or nothing at all. Put <C key="d">App</C> last. A last component that needs a value which nothing gives it, <C key="e">Card(title: str)</C>, gets it too. From 0.24.8</>],
                    [<>A class name put together from pieces, <C key="a">f&quot;bg-{"{tone}"}-100&quot;</C></>, <>Tailwind never sees it whole, so a production build has no CSS for it. See <A key="b" href="/docs/styling">Styling</A></>],
                    [<>An <C key="a">img</C> without <C key="b">alt=</C></>, <>Someone who can&apos;t see it doesn&apos;t know what it shows. Say what it shows, or write <C key="c">alt=&quot;&quot;</C> for decoration. An <C key="d">area</C> with a link gets it too. From 0.20.0</>],
                    [<><C key="a">autoplay=True</C> on a video or an audio with sound</>, <>Browsers don&apos;t start one before someone has clicked on the page. Add <C key="b">muted=True</C>, or start it from a button. From 0.20.0</>],
                    [<>A field a <C key="a">TypedDict</C> doesn&apos;t have, <C key="b">product[&quot;stock&quot;]</C></>, <>It is misspelled, or the backend renamed it. The warning names the closest field there is. See <A key="c" href="/docs/fastapi#changes">A FastAPI backend</A>. From 0.23.9</>],
                    [<>A number or a date where a component takes text, <C key="a">Badge(count)</C></>, <>Most components show it anyway, but one that works on the text stops the page. Write <C key="b">str(count)</C>, or <C key="c">day.isoformat()</C> for a date. A component of your own can take both: <C key="d">label: str | int</C>. From 0.24.1</>],
                    [<>Something a later version will remove: a name you import, an argument, a setting or an option</>, <>The warning says what to write instead, at each line to change. Your app works as before until then, for <A key="a" href={`${site.github}/blob/main/STABILITY.md#warn-first`}>at least 30 days</A>. Nothing is on its way out today. From 0.24.2</>],
                  ]}
                />
                <H3>In VS Code</H3>
                <P>
                  The <A href={site.vscode}>spidder extension</A> underlines every error and warning where it is as you
                  type, with spidder 0.14.0 or later, and offers a fix for a misspelled name. With an older spidder it
                  runs <C>spidder check</C> each time you open or save a file. The whole app is checked, so renaming a
                  component in <C>components/card.py</C> shows the error in <C>app.py</C>, which uses it. It also shows
                  what each value updates, completes Tailwind classes, previews your app and runs your tests:{" "}
                  <A href="/docs/vscode">The VS Code extension</A> shows how to use each.
                </P>
                <H3 id="editors">In other editors</H3>
                <P>
                  <C>spidder lsp</C> is a language server: an editor starts it, and it shows what <C>spidder check</C>{" "}
                  finds as you type, before you save, with the fix for a misspelled name. It reads the text in the
                  editor, not the file on disk, and checks the whole app the file belongs to, about 150 ms after you stop
                  typing. A check of an app of 40 files takes about 15 ms. From 0.14.0.
                </P>
                <P>
                  In Neovim 0.11 or later, add this to <C>init.lua</C>:
                </P>
                <CodeBlock
                  lang="lua"
                  title="init.lua"
                  code={`vim.lsp.config("spidder", {
  cmd = { "spidder", "lsp" },
  filetypes = { "python" },
  root_markers = { "pyproject.toml" },
})
vim.lsp.enable("spidder")`}
                />
                <P>
                  In another editor, add a language server for Python files whose command is <C>spidder lsp</C>, talking
                  on stdin and stdout. It runs beside the Python language server you already use: spidder reports only
                  spidder&apos;s problems. <C>spidder</C> must be on the editor&apos;s <C>PATH</C>, so start the
                  editor from your project&apos;s virtual environment, or give the full path to <C>spidder</C> in{" "}
                  <C>.venv/bin</C> (<C>.venv\Scripts</C> on Windows). It logs one line per check, with how long it
                  took, to the editor&apos;s language server log.
                </P>
                <H3>In CI and before a commit</H3>
                <Table
                  head={["Exit status", "Meaning"]}
                  rows={[
                    [<C key="0">0</C>, "No errors. There may be warnings"],
                    [<C key="1">1</C>, "At least one error"],
                    [<C key="2">2</C>, "Bad arguments"],
                  ]}
                />
                <P>
                  So a failing check fails the job or stops the commit. In a GitHub Actions workflow:
                </P>
                <CodeBlock
                  lang="bash"
                  title=".github/workflows/check.yml (the step)"
                  code={`- run: pip install spidder && spidder check`}
                />
                <H3>As JSON, for editors</H3>
                <P>
                  <C>spidder check --json</C> prints the same problems as one line of JSON, for editors and scripts.
                  Lines and columns count from 1, and columns count characters.
                </P>
                <CodeBlock
                  lang="javascript"
                  title="spidder check --json"
                  code={`{"version":1,"files":["app.py","parts.py"],"problems":[
  {"severity":"error","file":"app.py","line":7,"column":22,"end_line":7,"end_column":27,
   "code":"unknown-name","message":"\`coutn\` is not defined in this component","suggestion":"count"},
  ...]}`}
                />
                <Table
                  head={["Field", "What it holds"]}
                  rows={[
                    [<C key="a">severity</C>, <><C key="b">&quot;error&quot;</C> or <C key="c">&quot;warning&quot;</C></>],
                    [<C key="a">file</C>, <>The file, from the folder spidder ran in. <C key="b">null</C> for a problem with no one file, such as two files importing each other</>],
                    [<><C key="a">line</C>, <C key="b">column</C></>, <>Where it starts. <C key="c">null</C> for a problem with no place in the code</>],
                    [<><C key="a">end_line</C>, <C key="b">end_column</C></>, "Where it ends: after the name or string it points at"],
                    [<C key="a">code</C>, <>The kind of problem, such as <C key="b">unknown-name</C>, <C key="c">unknown-prop</C>, <C key="e">unknown-class</C> or <C key="d">deprecated</C>, something a later version will remove. It stays the same when a message is reworded</>],
                    [<C key="a">message</C>, "What spidder build would say"],
                    [<C key="a">suggestion</C>, <>For a name that looks misspelled, the one in scope it is closest to, to write in place of the span; <C key="b">null</C> otherwise. From 0.13.0. For one that will be removed, its new name, from 0.24.2</>],
                  ]}
                />
      </>
    ),
  },
  cli: {
    title: "CLI: spidder",
    body: () => (
      <>
                <CodeBlock
                  lang="bash"
                  title="spidder --help"
                  code={`spidder new <folder>                                   # start a project
spidder dev [app.py] [--port N] [--component NAME] [--api URL]
            [--allow-host NAME]                        # serve with live reload
spidder build [app.py] [--out-dir DIR] [--component NAME] [--no-css]
              [--base /FOLDER/] [--host HOST] [--source-map] [--split]
              [--prerender | --no-prerender] [--precompress] [--no-inline]
                                                       # build dist/ for production
spidder preview [--port N] [--out-dir DIR] [--base /FOLDER/]
                [--allow-host NAME]                    # serve dist/ as a host does
spidder deploy [app.py] [--host HOST] [--dry-run] [--remote NAME]
               [--branch NAME] [--project NAME] [--domain NAME]
                                                       # build, then put dist/ online
spidder explain [app.py] [--json]                      # show what each value updates
spidder check [FILE.py ...] [--json]                   # every error and warning, without building
spidder api <openapi.json | module:app> [--out FILE] [--check]
                                                       # types and addresses from a FastAPI backend
spidder docs [NAME ...]                                # the docs of this version, offline
spidder agents                                         # write or update AGENTS.md, for AI tools
spidder lsp                                            # errors as you type, for any editor
spidder test [PATH ...] [-k EXPRESSION] [--open | --json] [--browser NAME]
                                                       # run the tests in a browser
spidder <app.py> [--out-dir DIR] [--release]           # compile one file
spidder runtime [--out-dir DIR] [--release]            # write the runtime alone
spidder --version`}
                />
                <P>
                  <C>spidder --help</C> prints this list, and so does <C>-h</C> or <C>--help</C> after any command.
                </P>
                <P>
                  <C>spidderc</C> is the same program under its older name, so every command works with either. Where{" "}
                  <C>[app.py]</C> is optional, spidder reads <C>entry</C> from the project&apos;s{" "}
                  <C>pyproject.toml</C>, and otherwise looks for <C>app.py</C>.
                </P>
                <H3>spidder new</H3>
                <P>
                  Makes a folder with a starter app and prints the next two commands. See{" "}
                  <A href="/docs/projects">Projects and builds</A>.
                </P>
                <H3>spidder build</H3>
                <P>
                  Writes a static site to <C>dist/</C>, or <C>--out-dir</C>: <C>index.html</C>, one minified bundle,{" "}
                  <C>styles.css</C> unless <C>--no-css</C>, and the files in <C>public/</C>, after removing the files
                  the last build wrote. It works offline, as Tailwind comes inside spidder (from 0.24.4), and warns about
                  class names Tailwind can&apos;t find. See{" "}
                  <A href="/docs/styling">Styling</A>. The page gets the <C>title</C> and <C>description</C> under{" "}
                  <C>[tool.spidder]</C> (from 0.20.1); see <A href="/docs/pages#head">Pages</A>.
                </P>
                <P>
                  <C>--base /myapp/</C> builds an app served from a sub-folder, and <C>--host</C> (<C>github</C>, the
                  default, <C>netlify</C>, <C>vercel</C>, <C>cloudflare</C> or <C>surge</C>) writes what that host needs
                  to show an app with pages at every path. Both can be set as <C>base</C> and <C>host</C> under{" "}
                  <C>[tool.spidder]</C>. See <A href="/docs/pages#online">Pages</A>.
                </P>
                <P>
                  <C>--source-map</C> also writes <C>app.js.map</C>, so an error in the running app points at the line
                  in your Python file. It is off by default, because the map holds your Python source and anything on a
                  public site can be read. From 0.9.0.
                </P>
                <P>
                  <C>--split</C> puts each page in a file of its own, loaded the first time it shows (from 0.16.0). Each
                  page&apos;s HTML is made in a browser on your machine when the build finds one (by default from
                  0.20.2): <C>--prerender</C> fails the build without one, and <C>--no-prerender</C> skips it. They can
                  be set under <C>[tool.spidder]</C>, as <C>split = true</C> and <C>prerender = true</C> or{" "}
                  <C>false</C>. See <A href="/docs/pages#prerender">Pages</A>.
                </P>
                <P>
                  <C>--precompress</C> writes a <C>.gz</C> copy beside each text file, already compressed as hard as
                  gzip goes, for a server of your own that sends it, such as nginx with <C>gzip_static on;</C>. The
                  hosts <C>--host</C> names compress by themselves, so it is off by default; <C>precompress = true</C>{" "}
                  under <C>[tool.spidder]</C> turns it on. From 0.20.2.
                </P>
                <P>
                  <Strong>A small page holds its files.</Strong> When a page stays under 14 KB gzipped with{" "}
                  <C>styles.css</C> and <C>app.js</C> written into it, about what a server sends before it waits to
                  hear back, the build writes them in, so a phone has the whole app after one round trip instead of
                  three. On a phone&apos;s network, a 200-row app paints about 300 ms sooner and answers its first
                  search about 250 ms sooner. A bigger page keeps the files, or takes only the stylesheet when that
                  alone fits; <C>--split</C>, <C>@js</C> scripts and <C>--source-map</C> keep the bundle apart.{" "}
                  <C>--no-inline</C>, or <C>inline = false</C> under <C>[tool.spidder]</C>, keeps both apart, for a
                  Content Security Policy that refuses inline styles, say. The files are written either way. From
                  0.20.7.
                </P>
                <H3 id="preview">spidder preview</H3>
                <P>
                  Serves the built folder the way a host serves it, so what you try on your machine is what a visitor
                  gets, and the browser&apos;s network tab shows the sizes they download. From 0.20.2.
                </P>
                <List>
                  <li>
                    <Strong>Compressed.</Strong> HTML, JavaScript, CSS, JSON and SVG go out gzipped to a browser that
                    accepts it, as GitHub Pages, Netlify, Vercel and Cloudflare send them. A plain file server such as{" "}
                    <C>python3 -m http.server</C> sends them as they are, often three to ten times larger.
                  </li>
                  <li>
                    <Strong>At the app&apos;s folder</Strong>, with <C>--base</C> or <C>base</C>, and{" "}
                    <Strong>every path</Strong>: a page&apos;s own HTML where the build wrote one, and otherwise the
                    app&apos;s page, for its <C>Router</C> to show the path.
                  </li>
                  <li>
                    <Strong>Ranges</Strong>, so a video or an audio can seek, as from a host.
                  </li>
                </List>
                <P>
                  It serves <C>dist/</C> as the last build left it, so build again after a change;{" "}
                  <C>spidder dev</C> serves your source with live reload. <C>--port</C> picks the port (8080 unless
                  set), <C>--out-dir</C> another folder, and <C>--allow-host</C> a forwarded address to answer besides
                  localhost.
                </P>
                <H3 id="deploy">spidder deploy</H3>
                <P>
                  Builds the app, with every option <C>spidder build</C> takes, and puts <C>dist/</C> online at the{" "}
                  <C>--host</C>, or <C>host</C> under <C>[tool.spidder]</C>. <C>--dry-run</C> builds and prints what it
                  would do, without doing it. From 0.19.0.
                </P>
                <Table
                  head={["Host", "What deploy does"]}
                  rows={[
                    [<><C key="a">github</C> (the default)</>, <>Commits <C key="b">dist/</C> as the whole <C key="c">gh-pages</C> branch (<C key="d">--branch</C>) and pushes it to <C key="e">origin</C> (<C key="f">--remote</C>) with git. The folder comes from the repository, as with <C key="g">--base /notes/</C> for one named <C key="h">notes</C>. Your own branch and files are untouched, and a build that changed nothing pushes nothing.</>],
                    [<C key="a">netlify</C>, <C key="b">netlify deploy --dir dist --prod</C>],
                    [<C key="a">vercel</C>, <C key="b">vercel deploy dist --prod</C>],
                    [<C key="a">cloudflare</C>, <><C key="b">wrangler pages deploy dist --project-name NAME</C>, the name from <C key="c">--project</C>, or the app&apos;s folder</>],
                    [<C key="a">surge</C>, <><C key="b">surge dist</C>, with <C key="c">--domain</C> when there is one</>],
                  ]}
                />
                <P>
                  spidder holds no sign-in. Git asks for yours if it needs one, and each host&apos;s own tool is installed
                  and signed in to once, by you; if it isn&apos;t installed, the error says how. The first push to{" "}
                  <C>gh-pages</C> ends with a reminder to set the repository&apos;s Pages source to that branch.
                </P>
                <H3>spidder dev</H3>
                <P>
                  Serves the file, and every file it imports, as a page at <C>http://127.0.0.1:8000/</C>, and mounts its
                  last component, or the one named by <C>--component</C>. Saving any of the files recompiles and reloads
                  the tab. An app with a <C>Router</C> is served at every path. A compile error
                  replaces the page with the compiler&apos;s report until the file is fixed. The page reloads fully, and
                  each <C>state()</C> comes back with the value it had (see{" "}
                  <A href="/docs/state#kept">State</A>). An error the app raises
                  while it runs is shown in a panel on the page, such as &quot;ValueError: invalid literal for int() with
                  base 10: &apos;abc&apos; in Num, app.py&quot;, naming the component and file; the browser&apos;s developer
                  tools show the line, since every compiled file comes with a source map back to your Python. See{" "}
                  <A href="/docs/pages#errors">Pages</A>. The maps make breakpoints work on your Python lines too: see{" "}
                  <A href="/docs/vscode#debugging">Debugging</A>.
                </P>
                <P>
                  It needs no network: Tailwind&apos;s in-browser compiler ships inside spidder, and the dev server serves
                  it, so the page loads nothing from the internet. From 0.9.0.
                </P>
                <P>
                  <C>--api URL</C> forwards every request under <C>/api/</C> to your backend, with its method,
                  headers and body. Set it for the project with <C>api = &quot;http://127.0.0.1:5000&quot;</C> under{" "}
                  <C>[tool.spidder]</C>. If the backend isn&apos;t running, the request fails with &quot;spidder dev could not
                  reach the API&quot;.
                </P>
                <P>
                  It answers only requests for this machine (<C>localhost</C>, <C>127.0.0.1</C>, <C>[::1]</C>), so
                  another website can&apos;t read your app by pointing its own name at your computer. Opened through a
                  forwarded address, such as a Codespace or a tunnel, it says so and names the fix:{" "}
                  <C>spidder dev --allow-host abc-8000.app.github.dev</C>. From 0.9.1.
                </P>
                <H3>spidder api</H3>
                <P>
                  Writes <C>api.py</C>, or <C>--out</C>, from a FastAPI backend&apos;s description: a type for each model,
                  and a function for the address of each route. It reads a saved <C>openapi.json</C>, or{" "}
                  <C>module:app</C>, which runs the backend&apos;s code. <C>--check</C> writes nothing and exits with 1 if the
                  file isn&apos;t what the description gives. See <A href="/docs/fastapi">A FastAPI backend</A>. From 0.23.9.
                </P>
                <H3 id="docs">spidder docs</H3>
                <P>
                  Prints the docs of the version you have, with no network. Alone, it lists every page and component by
                  name. From 0.24.0.
                </P>
                <CodeBlock
                  lang="bash"
                  title="Terminal"
                  code={`spidder docs forms       # a page
spidder docs Select      # a component's parameters
spidder docs upload      # any other word: the pages that mention it`}
                />
                <H3 id="agents">spidder agents</H3>
                <P>
                  Writes <C>AGENTS.md</C>, a short guide to spidder for an AI tool, and <C>CLAUDE.md</C>, which reads it
                  in for Claude Code. In a project that has them it updates spidder&apos;s part and leaves yours alone.{" "}
                  <C>spidder new</C> writes both. See{" "}
                  <A href="/docs/projects#ai">With an AI tool</A>. From 0.24.0.
                </P>
                <H3>spidder check</H3>
                <P>
                  Reports every error and warning in the app, or in the files named, and what they import, without
                  building. <C>--json</C> prints them for editors. It exits with 1 if it finds an error. See{" "}
                  <A href="/docs/check">Checking an app</A>. From 0.10.0.
                </P>
                <H3>spidder lsp</H3>
                <P>
                  A language server on stdin and stdout: an editor starts it, and it shows the problems{" "}
                  <C>spidder check</C> finds as you type, with the fix for a misspelled name. The VS Code extension
                  starts it for you; for other editors, see{" "}
                  <A href="/docs/check#editors">Checking an app: In other editors</A>. From 0.14.0.
                </P>
                <H3>spidder test</H3>
                <P>
                  Runs the tests (<C>test_*.py</C> files that import <C>spidder.testing</C>) in Chrome, Chromium, Edge
                  or Firefox, headless. <C>-k</C> picks tests by name, <C>--open</C> runs them in your own browser,{" "}
                  <C>--json</C> prints the results as JSON, and <C>--browser</C> names the browser. It exits with 1 if a
                  test fails. See <A href="/docs/testing">Testing</A>. From 0.11.0.
                </P>
                <H3>spidder explain</H3>
                <P>
                  Prints every live value in the file and the wires it writes, with line numbers. A prop wire into a
                  component from another file is shown at the call. The tutorial&apos;s{" "}
                  <A href="/docs/learn/wires">Wires chapter</A> shows how to read it.
                </P>
                <P>
                  <C>--json</C> prints the same as one line of JSON, for editors: each component&apos;s live values, with
                  their kind and where each is made, and every wire, with where it is. Lines and columns count as in{" "}
                  <C>spidder check --json</C>. The <A href="/docs/vscode">VS Code extension</A> shows it above your
                  code. From 0.13.0.
                </P>
                <H3>Compiling one file</H3>
                <Table
                  head={["Argument", "Meaning"]}
                  rows={[
                    [<C key="a">component.py</C>, <>The entry file. Every <C key="c">@component</C> in it is compiled and exported, and the files it imports are compiled with it.</>],
                    [<C key="b">--out-dir DIR</C>, <>Where to write the output. Default: <C key="d">dist</C>.</>],
                    [<C key="e">--release</C>, <>Write one minified bundle instead. See <A key="f" href="/docs/release">Release builds</A>.</>],
                  ]}
                />
                <P>A development build writes:</P>
                <List>
                  <li>
                    <C>DIR/&lt;name&gt;.js</C>: an ES module named after the input file, exporting one function per component.
                  </li>
                  <li>
                    One module per imported file, at the same path below <C>DIR</C>.
                  </li>
                  <li>
                    <C>DIR/runtime.js</C>: the shared runtime they import (signals, effects, conditionals, lists, attributes, and <C>mount</C>).
                  </li>
                </List>
                <P>
                  A release build writes only <C>DIR/&lt;name&gt;.js</C>. <C>spidder runtime</C> writes the runtime by
                  itself, minified with <C>--release</C>.
                </P>
                <Table
                  head={["Exit status", "Meaning"]}
                  rows={[
                    [<C key="0">0</C>, "Compiled"],
                    [<C key="1">1</C>, "A compile error or a file error; the report is on stderr"],
                    [<C key="2">2</C>, "Bad arguments"],
                  ]}
                />
      </>
    ),
  },
  security: {
    title: "Security",
    body: () => (
      <>
                <P>
                  spidder writes the JavaScript that runs in your users&apos; browsers, so some protections are built in,
                  and some stay your app&apos;s job, as in any framework.
                </P>
                <H3>What spidder does for you</H3>
                <Table
                  head={["Protection", "What it means"]}
                  rows={[
                    ["Text is text", <>Everything an app shows is written as text or as an attribute&apos;s value, never as HTML. The runtime has no <C key="a">innerHTML</C> or <C key="b">eval</C>, so what a user types can&apos;t become markup or code.</>],
                    ["Only known attributes", <>Elements take a fixed list of attributes, plus <C key="a">aria_</C> and <C key="b">data_</C> ones. There is no way to write <C key="c">onclick=&quot;...&quot;</C>, <C key="d">srcdoc</C>, or a <C key="e">script</C> or <C key="f">iframe</C> element from Python.</>],
                    [<><C key="a">javascript:</C> addresses</>, <>A literal one in <C key="b">href=</C> or <C key="c">src=</C> is a compile error. One worked out while the app runs is left off the link, and <C key="d">navigate()</C> refuses one, however it is spelled (<C key="e">&quot; Java\tScript:&quot;</C> too). From 0.9.1.</>],
                    [<C key="a">spidder dev</C>, <>Listens on 127.0.0.1 only, never serves files from outside <C key="b">public/</C>, and answers only requests for localhost, so other websites can&apos;t read the app you are working on. From 0.9.1.</>],
                    ["Nothing downloaded", <><C key="a">spidder build</C> downloads and runs no other program to make its CSS: Tailwind is inside spidder, and its JavaScript runs in a small engine that can&apos;t open a file or reach the network. Only if you set <C key="b">SPIDDER_TAILWIND</C> does it run the program you name. From 0.24.4.</>],
                    ["Releases", "Built in CI and published to PyPI without a stored token, through PyPI's trusted publishing."],
                  ]}
                />
                <H3>What stays your app&apos;s job</H3>
                <List>
                  <li>
                    <Strong>Your JavaScript.</Strong> Code you call with <C>@js</C> or <C>use=</C> runs as it is, and can
                    do anything JavaScript can, including writing HTML. See{" "}
                    <A href="/docs/javascript">Calling JavaScript</A>.
                  </li>
                  <li>
                    <Strong>Where links send people.</Strong> If an address comes from a user, such as <C>?next=</C>{" "}
                    after a login, check it is one of your own pages before <C>navigate()</C> goes there.
                  </li>
                  <li>
                    <Strong>Styles from users.</Strong> Text a user controls in a <C>style=</C> can change how the whole
                    page looks. Give <C>style=</C> a dict instead, from 0.24.9: a value in it can set{" "}
                    <A href="/docs/styling-without-tailwind#visitors">only its own property</A>.
                  </li>
                  <li>
                    <Strong>Your server.</Strong> Checks in the browser help people fill in a form. Your API still has to
                    check every request itself.
                  </li>
                </List>
                <H3>The December 2026 review</H3>
                <P>
                  Before the compiler&apos;s repository opens, we reviewed the compiled code and runtime,{" "}
                  <C>spidder dev</C>, the Tailwind download, the release pipeline and the Rust dependencies. It found two
                  problems, both fixed in 0.9.1: in 0.9.0 and earlier, a <C>javascript:</C> address from user input ran
                  code when its link was followed, and <C>spidder dev</C> answered requests for any host name, which a
                  website could use to read the app under development (DNS rebinding). If an app of yours puts an
                  address from a user or a server into a link, upgrade: <C>pip install -U spidder</C>.
                </P>
                <H3>Reporting a problem</H3>
                <P>
                  Please don&apos;t report a security problem in a public issue. Email{" "}
                  <A href="mailto:thecodeheist01@gmail.com">thecodeheist01@gmail.com</A>, saying what is affected, which
                  version (<C>spidder --version</C>), and how to reproduce it. Problems in spidder.ui&apos;s components can
                  also be reported privately on{" "}
                  <A href="https://github.com/spidder-dev/components/security/advisories/new">its repository</A>.
                </P>
      </>
    ),
  },
  limitations: {
    title: "Limitations",
    body: () => (
      <>
                <H3>Not supported yet</H3>
                <List>
                  <li>Resuming a broken upload, or sending a large file in pieces</li>
                  <li>WebSockets and server-sent events. Text and JSON Lines can be <A href="/docs/streaming">streamed</A></li>
                  <li>The WebAssembly back end</li>
                  <li>
                    Python&apos;s modules beyond those on <A href="/docs/stdlib">Standard library</A>, and parts of those,
                    such as <C>math.gamma</C> and regex features JavaScript can&apos;t match, such as atomic groups
                  </li>
                  <li>
                    <C>**kwargs</C> and positional-only parameters on a component, and the rarer class features listed under{" "}
                    <A href="/docs/classes">Classes</A>
                  </li>
                </List>
                <H3>Known gaps</H3>
                <List>
                  <li>
                    <Strong>The dev server styles more than a build.</Strong> Its Tailwind runs in the browser and styles
                    class names built from pieces, which a real build leaves out. <C>spidder build</C> warns about those.
                  </li>
                  <li>
                    <Strong>No caching.</Strong> Two components fetching one URL make two requests.
                  </li>
                  <li>
                    <Strong>Light minification.</Strong> Release builds remove comments and indentation but don&apos;t
                    rename, by design. Each bundle carries its own runtime, so two apps on one page ship it twice.
                  </li>
                  <li>
                    <Strong>Imports name what they take.</Strong> <C>import widgets</C> and{" "}
                    <C>from widgets import badge</C>, a whole module, are errors: write <C>from widgets import Badge</C>.
                    An import from above the entry file&apos;s folder needs that folder named in <C>paths</C> under{" "}
                    <C>[tool.spidder]</C> (see <A href="/docs/imports#paths">Multiple files</A>).
                  </li>
                  <li>
                    <Strong>A set keeps the order items were added in.</Strong> Python&apos;s order comes from hashing,
                    and for strings changes from run to run, so <C>str()</C> of a set can list items differently.
                  </li>
                  <li>
                    <Strong>Keys that are strings of digits come first.</Strong> <C>list({"{"}&quot;b&quot;: 1,
                    &quot;10&quot;: 2{"}"})</C> is <C>[&apos;10&apos;, &apos;b&apos;]</C>, where Python keeps the order they
                    were added in, because JavaScript orders an object&apos;s whole-number names first. Int keys
                    aren&apos;t affected.
                  </li>
                  <li>
                    <Strong>A generator expression makes its whole list at once.</Strong>{" "}
                    <C>any(check(x) for x in xs)</C> calls <C>check</C> on every item, where Python stops at the first
                    true one. The answer is the same unless <C>check</C> raises or has side effects.
                  </li>
                  <li>
                    <Strong>A prop read always costs an effect</Strong>, even when the caller passes a constant, because a
                    component is compiled once for every caller. It costs memory, not time.
                  </li>
                  <li>
                    <Strong>Unchanged text is rewritten.</Strong> When a value changes, every text node that reads it is
                    written again, even if its own text comes out the same. Attributes already skip these writes.
                  </li>
                  <li>
                    <Strong>Shared props wake every row.</Strong> With 1,000 rows reading a shared <C>selected</C> prop,
                    changing it writes to the page once or twice, but all 1,000 row effects recompute.
                  </li>
                  <li>
                    <Strong>Whole floats</Strong> show their <C>.0</C> only where the compiler can tell they are floats.
                    A parameter, a value from a server, or a float inside a list shows as an int:{" "}
                    <C>str([1.0])</C> is <C>&apos;[1]&apos;</C>. Format with <C>{'f"{x:.1f}"'}</C> when it matters (see{" "}
                    <A href="/docs/python-semantics">Python semantics</A>).
                  </li>
                </List>
                <H3>By design</H3>
                <List>
                  <li>The UI layer is a typed subset of Python, not the whole dynamic language.</li>
                  <li>
                    <C>pandas</C>, <C>numpy</C> and PyTorch are C-backed and cannot run in the browser. Run them on your
                    server and call them from the UI.
                  </li>
                  <li>
                    A small generated JavaScript layer ships. The promise is no JavaScript <em>you</em> write, not no
                    JavaScript at all, unless you choose to call a JavaScript library with{" "}
                    <A href="/docs/javascript">@js</A>.
                  </li>
                </List>
      </>
    ),
  },
  glossary: {
    title: "Glossary",
    body: () => (
      <>
                <Table
                  head={["Term", "Meaning"]}
                  rows={[
                    ["Signal", "A reactive value that remembers which effects read it. Each state(...) becomes one."],
                    ["Effect", "A small function that writes one DOM node, re-run when a signal it reads changes."],
                    ["Surgical update", "Writing only the node whose value changed, with no diffing."],
                    ["Branch", "One side of a conditional: what shows when the condition is true, or false."],
                    ["Ownership", "Every effect belongs to the part of the page that made it, and stops when that part is removed."],
                    ["Key", "A row's identity, used to tell a moved row from a new one."],
                    ["Reconciliation", "Working out which rows to keep, move, remove and build when a list changes."],
                    ["Truthiness", "Whether a value counts as true. Python and JavaScript disagree for empty lists and dicts."],
                    ["Prop", "A value passed into a component: one of its parameters."],
                    ["Getter", "A function that returns the current value. Props are passed as getters so a child always reads the latest one."],
                    ["Callback", "A function a parent hands to a child, so the child can report back."],
                    ["Computed value", "A plain assignment in a component: a live value worked out from others, recalculated once per change."],
                    ["Children", "The parameter that holds the caller's elements, placed where the component chooses."],
                    ["Mount", "Putting a component on the page. Unmounting takes it off and stops its effects."],
                    ["Entry file", "The file spidder starts from: the one you name, or entry in pyproject.toml. The files it imports are compiled with it."],
                    ["Release build", "The version you ship: one small file. spidder build makes one."],
                    ["Bundle", "Several files of code combined into one."],
                    ["Tree-shaking", "Leaving out code nothing uses."],
                    ["Minifying", "Removing what only people need, such as comments and indentation, to make code smaller."],
                    ["Event value", "What an event means for its element: the text typed, the box ticked, the option picked, the key pressed."],
                    ["Lifetime", "From when a component appears on the page to when it leaves."],
                    ["Fetch", "Asking a server for data over HTTP. fetch(url) gives data, loading and error as live values."],
                    ["Stale response", "An answer to a request that has since been replaced by a newer one. spidder never shows one."],
                    ["POST, PUT, PATCH, DELETE", "Ways to send a change to a server: create, replace, change part of, remove."],
                    ["Headers", "Extra information sent with a request, such as a sign-in token."],
                    ["Proxy", "A server in the middle that forwards requests. spidder dev --api forwards /api/ to your backend."],
                    ["CPython", "The standard Python. spidder's arithmetic, builtins and formatting give CPython's answers."],
                    ["Helper function", "A plain def at the top of a file that computes a value. It compiles to a JavaScript function."],
                    ["Format spec", "The part after : in an f-string, such as .2f or >10, that says how to show a value."],
                    ["Abort", "Cancelling a request that is still out, as spidder does when its component leaves."],
                    ["Form control", "An element someone types into or picks from: input, textarea or select."],
                    ["Component library", "Ready-made components you import instead of styling your own: spidder.ui."],
                    ["ARIA", "Attributes that tell screen readers what an element is and its state."],
                    ["PyPI", "The Python Package Index, where pip installs packages from."],
                    ["Wheel", "A ready-built Python package for one platform. spidder's wheels carry the compiled compiler."],
                    ["Project", "A folder made by spidder new: app.py, components/, public/ and pyproject.toml."],
                    ["Static host", "Any server that sends files as they are, with no code running on it."],
                    ["Page", "One of an app's screens, shown for its own path, such as /people/42. A Router picks it from a table."],
                    ["Param", "A part of a path that changes, written <id> in the table and passed to the page as a prop."],
                    ["Query string", "The part of a URL after ?, such as ?q=ada. location() gives it as a dict."],
                    ["Base", "The folder an app is served from, such as /myapp/. The app's own paths are written without it."],
                    ["Rewrite", "A host's rule to send its index.html for a path that has no file of its own."],
                    ["Error page", "The page a Router shows, given the error as message, in place of a page that raised. Set with error=."],
                    ["Encoding (a URL)", "Writing each character that means something in a URL, such as & or /, as % and two hex digits, so text can go in it. quote and urlencode do it."],
                    ["Element", "What a view is made of: div(...), a component call, or a list of them. Element, from spidder, is the type hint for one."],
                    ["MIME type", "A label for what kind of data a file holds, such as image/png or application/pdf. A picked file's type."],
                    ["Multipart form", "A request body that carries files and text fields together, as an HTML form with a file field sends. A dict holding files is sent as one."],
                    ["Blob URL", "An address the browser makes for data it holds, such as a picked file. preview(file) gives one, and spidder frees it."],
                    ["Drop zone", "An element that takes dropped files: in spidder, any element with on_drop."],
                    ["Builder prop", "A prop hinted Callable[[...], Element]: the caller passes a lambda, and the component calls it to build elements for each row."],
                  ]}
                />
                <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-ink-900 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[16px] font-semibold text-silk">Want to hear when the next phase ships?</p>
                    <p className="mt-1 text-[14px] text-silk-2">Get updates by email: what changed, and how to upgrade.</p>
                  </div>
                  <Link
                    href="/#waitlist"
                    className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-venom px-5 text-[14px] font-medium text-on-venom hover:bg-[#f0182a]"
                  >
                    Get updates
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
      </>
    ),
  },
};
