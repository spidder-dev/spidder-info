import clsx from "clsx";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";

type Status = "done" | "next" | "later";

const milestones: { phase: string; title: string; body: string; status: Status }[] = [
  {
    phase: "Phase 0",
    title: "The compiler spike",
    body: "Components, state, nested elements and surgical text updates. Errors point at your Python line.",
    status: "done",
  },
  {
    phase: "Phase 1",
    title: "Conditionals and keyed lists",
    body: "Python's own if-expressions and list comprehensions, with the minimum DOM work, verified in a real browser.",
    status: "done",
  },
  {
    phase: "Phase 2",
    title: "Components, props and dynamic attributes",
    body: "Components that take props, children and callbacks, with every call checked at build time. Props stay surgical across component boundaries.",
    status: "done",
  },
  {
    phase: "Phase 3",
    title: "Release builds, and components across files",
    body: "One minified file that ships only the runtime an app uses, behaving exactly like the development build. Components import from other files with plain Python, every call still checked.",
    status: "done",
  },
  {
    phase: "Phase 4",
    title: "Forms, and a first component library",
    body: "Handlers receive what was typed, ticked, picked or pressed, and forms never reload the page. spidder.ui: ten accessible components, written in spidder itself.",
    status: "done",
  },
  {
    phase: "Phase 5",
    title: "Installable: pip install spidder",
    body: "Wheels on PyPI for Linux, macOS and Windows. spidder new starts a project, spidder dev serves it with live reload, and spidder build writes a dist/ folder with only the Tailwind CSS your classes use.",
    status: "done",
  },
  {
    phase: "Phase 6",
    title: "Lifetime and data",
    body: "on_mount, on_cleanup and timers that stop with their component, and fetch, which loads data and fetches again when the state its URL reads changes. No dependency lists. Released as 0.2.0, with Spinner, Toast and AsyncView.",
    status: "done",
  },
  {
    phase: "Phase 7",
    title: "Sending data",
    body: "post, put, patch and delete, with double submits ignored and then=reload to refresh. Headers and credentials for APIs that need sign-in, and spidder dev --api to use your own backend.",
    status: "done",
  },
  {
    phase: "Phase 8",
    title: "Python that just works",
    body: "Arithmetic, builtins, string methods, slices, format specs, and helper functions and constants across files. Every answer checked against CPython: 362 of 362 match.",
    status: "done",
  },
  {
    phase: "Phase 9",
    title: "Computed values",
    body: "total = sum(prices) in a component is a live value, worked out once per change and before anything shows it. An equal result writes nothing. Released with Phases 7 and 8 as 0.3.0.",
    status: "done",
  },
  {
    phase: "Phase 10",
    title: "Dialog, Menu and Table",
    body: "A modal Dialog that keeps focus and gives it back, a Menu you can drive from the keyboard, and a Table that sorts as Python's sorted does. Plus Avatar, Progress, Skeleton and 24 icons, a redesign of the whole library, one accent colour set in pyproject.toml, and className= on every component. Apps that don't use the library are unchanged, to the byte, and apps that restyle nothing leave out class merging. Released as 0.4.0.",
    status: "done",
  },
  {
    phase: "0.5.0",
    title: "The components, a package of their own",
    body: "The twenty components moved to a public repository, spidder-dev/components, one file each, with a playground and a guide for contributors. They ship on PyPI as spidder-ui, which pip install spidder installs, so pip install -U spidder-ui brings newer components without a new compiler.",
    status: "done",
  },
  {
    phase: "Phase 11",
    title: "Pages",
    body: "A Router shows the page for the URL's path, from a table of patterns the compiler checks against each page's props. Links between pages don't reload, the back button returns to where each page was scrolled, and spidder build prepares the app for GitHub Pages, Netlify, Vercel, Cloudflare Pages or Surge, at the site's root or in a sub-folder. Released as 0.6.0.",
    status: "done",
  },
  {
    phase: "0.7.0",
    title: "Error pages, text in a URL, and your own table cells",
    body: "A page that raises an error is replaced by the Router's error page, and spidder dev shows the error on the page. quote, quote_plus and urlencode from urllib.parse put any text in an address. A prop hinted Callable[[...], Element] takes a lambda that builds elements, which is how spidder.ui's Table (spidder-ui 0.2.0) puts a button or a badge of your own in a cell.",
    status: "done",
  },
  {
    phase: "0.8",
    title: "File uploads",
    body: "A file input gives the files picked, on_drop the files dropped, and preview() shows an image before it goes. post sends a file as its bytes, or a dict holding files as a form that FastAPI, Flask and Django read, with progress from 0 to 100 and upload.cancel(). spidder.ui gains FilePicker and MultiFilePicker, which check types and sizes, in spidder-ui 0.3.1. Released as 0.8.0 and 0.8.1.",
    status: "done",
  },
  {
    phase: "0.9",
    title: "The walls of a first real app",
    body: "Helpers are plain Python: if, loops, try and except, and lists, dicts and sets of their own. state() at the top of a file is shared by every component. @js calls a JavaScript library, and use= hands it an element to draw in. Tuples, sets, @dataclass records, map, filter and isinstance work as Python's do, checked against CPython. Errors in the running app point at the Python line, and spidder dev works offline. Released as 0.9.0, with a security fix in 0.9.1.",
    status: "done",
  },
  {
    phase: "0.10",
    title: "Proof and tools",
    body: "Every page of the browser suite runs in Chrome, Firefox and WebKit. A security review before the code opened, with its fixes in 0.9.1. A benchmark against plain JavaScript, Solid, Svelte and React, and leak tests that mount and remove components hundreds of times and count what is left. spidder check reports every error and warning in an app without building it, and as JSON for editors. Released as 0.10.0.",
    status: "done",
  },
  {
    phase: "0.11",
    title: "Tests in Python",
    body: "spidder test runs tests of your components, written in Python, in a browser already on your machine: they find what a person sees, click and type, and assert what the page shows, with every action waiting for the page. mock_fetch stands in for the server, render(url=) opens an app at a path, and a new project starts with two tests. Released as 0.11.0.",
    status: "done",
  },
  {
    phase: "0.12",
    title: "Testing a whole app",
    body: "calls() checks what a component tells its parent, and wait() moves the test page's clock on at once, for timers and slow answers. spidder new says how to run its tests. A Learn chapter tests the habit tracker step by step, and the docs answer how to test forms, lists, shared state, links and more. Released as 0.12.0.",
    status: "done",
  },
  {
    phase: "0.13",
    title: "Your editor",
    body: "The VS Code extension, also on Open VSX for Cursor, underlines spidder's errors as you save with a quick fix for a misspelled name, shows above each value what it updates on the page, completes Tailwind classes, shows your app beside the code, and runs your tests. spidder explain --json and did-you-mean suggestions give it what it shows. Released as 0.13.0, with the extension's 0.3.0.",
    status: "done",
  },
  {
    phase: "0.14",
    title: "Errors as you type",
    body: "spidder lsp is a language server: errors and the fix for a misspelled name show while you type, before you save, in VS Code and in any editor that can start a language server, such as Neovim. It reads the editor's text and checks the whole app again after each pause, in about 15 ms for an app of 40 files. Released as 0.14.0, with the extension's 0.4.0.",
    status: "done",
  },
  {
    phase: "0.15",
    title: "Breakpoints on your Python",
    body: "Set a breakpoint on a line of your Python and run spidder: Debug app in VS Code: the app stops there, in your .py file. A lambda stops each time it is called, a computed value each time it changes, and state shows its value. Released as 0.15.0, with the extension's 0.5.0.",
    status: "done",
  },
  {
    phase: "0.16",
    title: "Room for bigger apps",
    body: "Components shared between apps, from a folder named in pyproject.toml. spidder dev keeps each state()'s value when you save. spidder build --prerender writes each page's HTML, so it shows before the JavaScript loads, and --split loads each page's code the first time it shows. Clearing a long list is faster, and STABILITY.md says what a version number promises. Released as 0.16.0, with the extension's 0.5.1, which checks a shared folder's files as you type.",
    status: "done",
  },
  {
    phase: "0.17",
    title: "Python's standard library",
    body: "import math, random, json, datetime, re, statistics, string and itertools, with Counter, defaultdict and functools.reduce, in components and helpers. Each gives CPython's answers and raises its errors, checked against CPython case by case, and an app ships only the functions it calls. Released as 0.17.0.",
    status: "done",
  },
  {
    phase: "0.18",
    title: "Ids and keyboard focus",
    body: "unique_id() gives each copy of a component ids of its own, so a field can point at its error and a tab at its panel, and focus() moves the keyboard focus from a handler, as arrow keys between tabs need. An app that uses neither ships the same bytes as before. Released as 0.18.0. 0.18.1 brings spidder-ui 0.5.1: the accessibility fixes they made possible, and ten new components from Textarea to DatePicker, each in two looks. 0.18.2 makes apps with a file picker about 2 KB smaller, and 0.18.3 apps that use dates up to about 4 KB smaller.",
    status: "done",
  },
  {
    phase: "0.19",
    title: "Much more of Python",
    body: "Classes with methods, properties, inheritance and dunder methods, Enum, match, generators, comprehensions of every kind, unpacking, dict keys that are not strings, and if, for and def in a component's body. time, uuid, zoneinfo, deque, named tuples, NormalDist and partial join the standard library. spidder deploy puts an app online, read_text() reads a picked file, and requests can retry and show a change before the server answers. Released as 0.19.0, with spidder-ui 0.6.0. 0.19.1 adds page_title() for the browser tab, keeps what the server said in a failed request's error, lets then= take a def, and ships with spidder-ui 0.8.0.",
    status: "done",
  },
  {
    phase: "0.20",
    title: "Images, video and audio",
    body: "State plays, pauses and seeks a video or an audio, and their events give the time, the length and what went wrong. spidder test can say what a video, an audio or an image did, and two warnings catch an image without alt and a video that won't autoplay. Forty-one more HTML and SVG elements. Released as 0.20.0, with spidder-ui 0.9.0's Image, AudioPlayer and VideoPlayer. 0.20.1 gives built pages a real title and description, for search results and link previews, and ships with spidder-ui 0.9.2. 0.20.2 writes each page's HTML by default, keeping what a visitor types before the app loads, and adds spidder preview; 0.20.3 builds in VirtualList; 0.20.4 lets components take their children by position; 0.20.5 lets an element's classes go first, in brackets, and gets the project's title back on a pre-rendered page; 0.20.6 builds in spidder-ui 0.11.0, with Page, a whole page that looks finished with no classes, and components that take their content by position; 0.20.7 writes a small page's stylesheet and code into it, so a phone has the app after one round trip, and mounts long lists with less work.",
    status: "done",
  },
  {
    phase: "0.21",
    title: "Charts",
    body: "Thirteen charts in spidder.ui, from BarChart and LineChart to Heatmap and ScatterChart, drawn in Python with no JavaScript library and in the pre-rendered page: all thirteen in one app come to about 40 KB gzipped, spidder's own code included. Each has a table of its numbers, tooltips, and arrow keys that read it to a screen reader. Released as 0.21.0, with spidder-ui 0.12.0.",
    status: "done",
  },
  {
    phase: "0.22",
    title: "Dark mode",
    body: "A page can be light or dark, and its visitor can choose: set_theme() in a handler, theme() to read it, and Tailwind's dark: classes for the look. The choice is kept for the next visit and applied before the page is drawn, so a dark page never flashes white. Released as 0.22.0; 0.22.1 lets className= replace a component's dark colour too. spidder-ui 0.13.0 gives every component a dark look and adds ThemeToggle.",
    status: "done",
  },
  {
    phase: "0.23",
    title: "Tables from your server",
    body: "A pandas DataFrame, or a list of dicts, shown in the browser while its rows stay on your server. spidder.server answers a page at a time, sorted, searched and filtered, with only the columns you list, and table_route adds it to a FastAPI app in one line, with your login check. download() saves a file from the server with a sign-in token. Timers take a function by name, and an optional callback can be tested in a handler. Released as 0.23.0; 0.23.1 builds in spidder-ui 0.14.0, with DataTable, the table that asks for the pages. 0.23.2 adds filters by column and a row of totals, added up on the server over every row that matches. 0.23.3 draws small charts in a table's cells: a line, bars or progress in each row. 0.23.4 and 0.23.5 keep what a table is showing in the page's link, so a refresh, the back button and a copied link return to it. 0.23.6 puts a box to tick in each row, and buttons that act on all the ticked rows at once. 0.23.7 lets people hide the columns they don't need. 0.23.8 has charts that go with a table: pressing a bar shows its rows, and the server adds up the bars. 0.23.9 adds spidder api, which writes the types and addresses of a FastAPI backend for your pages, and a warning for a field the backend doesn't have.",
    status: "done",
  },
  {
    phase: "0.24",
    title: "From the page to your Python",
    body: "On the page spidder dev serves, press Alt+X and click any part of the app: a box names the line of Python that makes it, says what changes it, and opens the line in your editor. spidder docs prints the docs of the version you have, offline, and spidder agents writes AGENTS.md, a short guide for the AI tool that helps you. Released as 0.24.0; 0.24.1 shows text that was left out next to an f-string, warns about a number where a component takes text, and adds theme_choice(), what a visitor chose: light, dark or auto. 0.24.2 gives a test the same result on a busy machine, and can warn before a later version removes something. In 0.24.3, what an error suggests fits the value: a dict stays a dict, and a set stays a set. From 0.24.4, Tailwind is inside spidder: a build downloads nothing and works offline from the first one, which used to download about 100 MB. In 0.24.5, spidder itself is half the download: 5 to 6 MB. 0.24.7 adds saved_state(), a value the browser keeps between visits, and warns about a misspelled class name. 0.24.8 warns about a page that starts with the wrong component. 0.24.9 styles an element with a Python dict, for apps without Tailwind classes, and warns about a misspelled name in one. 0.24.10 joins two dicts with |, as Python does. 0.24.11 shows an answer while it is still arriving, such as an AI's reply, with stream=.",
    status: "done",
  },
  {
    phase: "Later",
    title: "A WebAssembly backend",
    body: "WASM changes only the final compile stage. It ships when real apps need faster computation between updates.",
    status: "later",
  },
];

export function Roadmap() {
  return (
    <section id="roadmap" className="relative scroll-mt-24 border-y border-white/[0.06] bg-ink-900/50 py-28 sm:py-36">
      <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] [&>*]:min-w-0">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading eyebrow="Roadmap" title="Built in the open, one strand at a time.">
            Each phase ships with tests, and the changelog says what it adds. Lists were the
            milestone most likely to break the design, then components. Both held, and nothing had to be redesigned.
          </SectionHeading>
        </div>

        <ol className="relative">
          {/* The thread. */}
          <span aria-hidden className="absolute top-3 bottom-3 left-[11px] w-px bg-gradient-to-b from-venom via-white/15 to-white/0" />
          {milestones.map((m, i) => (
            <Reveal as="li" key={m.title} delay={i * 0.06} className="relative pb-10 pl-12 last:pb-0">
              <span
                aria-hidden
                className={clsx(
                  "absolute top-1.5 left-0 flex size-[23px] items-center justify-center rounded-full border",
                  m.status === "done" && "border-venom bg-venom/15",
                  m.status === "next" && "border-venom-bright bg-ink-950",
                  m.status === "later" && "border-white/15 bg-ink-950",
                )}
              >
                <span
                  className={clsx(
                    "size-2 rounded-full",
                    m.status === "done" && "bg-venom-bright",
                    m.status === "next" && "animate-pulse bg-venom-bright",
                    m.status === "later" && "bg-white/20",
                  )}
                />
              </span>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[12px] text-silk-3">{m.phase}</span>
                {m.status === "done" && (
                  <span className="rounded-full bg-venom/15 px-2 py-0.5 text-[11px] font-medium text-venom-bright">Shipped</span>
                )}
                {m.status === "next" && (
                  <span className="rounded-full border border-white/15 px-2 py-0.5 text-[11px] font-medium text-silk-2">
                    In progress
                  </span>
                )}
              </div>
              <h3 className={clsx("mt-2 text-[19px] font-semibold tracking-tight", m.status === "later" && "text-silk-2")}>
                {m.title}
              </h3>
              <p className="mt-2 max-w-lg text-[14.5px] leading-relaxed text-silk-3">{m.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
