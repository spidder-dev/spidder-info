/**
 * The docs page's sections, in order. The sidebar and the page both read this, so they can't disagree.
 * `description` is the section's line in search results and link previews: keep it true to the section.
 */
export const docsToc = [
  {
    group: "Introduction",
    items: [
      {
        id: "overview",
        label: "What is spidder?",
        description: "spidder compiles Python UI components ahead of time into small, readable JavaScript that updates exactly the DOM node that changed.",
      },
      {
        id: "features",
        label: "Features",
        description: "What spidder does: plain Python with no JSX, surgical DOM updates, no virtual DOM, errors at build time, keyed lists and readable output.",
      },
      {
        id: "mental-model",
        label: "How it works",
        description: "The one idea to hold on to: a component body runs once, builds real DOM nodes, and connects each reactive value to the nodes that show it.",
      },
      {
        id: "how-it-works",
        label: "How it works: live demo",
        description: "Follow one counter from a Python file to one write on the page: how spidder's compiler parses, analyses and generates JavaScript at build time, and what runs in the browser when you click.",
      },
      {
        id: "comparison",
        label: "Compared with React",
        description: "If you have used React, most ideas map across directly: state, props, children, conditionals, lists and effects, side by side.",
      },
      {
        id: "status",
        label: "Status and requirements",
        description: "spidder is pre-alpha and compiles a deliberately small part of Python. How it is tested, and what you need to install and run it.",
      },
    ],
  },
  {
    group: "Getting started",
    items: [
      {
        id: "quick-start",
        label: "Quick start",
        description: "Install spidder, make a project and run it with live reload: about a minute.",
      },
      {
        id: "vscode",
        label: "VS Code extension",
        description: "The spidder extension for VS Code, Cursor and VSCodium: errors as you type with quick fixes, what each value updates, Tailwind completion, a live preview, breakpoints on your Python and your tests, and how to use each.",
      },
      {
        id: "projects",
        label: "Projects and builds",
        description: "The folder spidder new makes, what each file is for, and what spidder dev and spidder build do with it.",
      },
      {
        id: "inspect",
        label: "From the page to your Python",
        description: "Press Alt+X on the page spidder dev serves and click any part of it: a box shows the line of Python that makes it, what changes it, and opens the line in your editor.",
      },
      {
        id: "styling",
        label: "Styling with Tailwind",
        description: "spidder needs no CSS of its own: className takes any class names, and spidder dev and spidder build set Tailwind up for you, offline too: nothing to install or download.",
      },
      {
        id: "styling-without-tailwind",
        label: "Styling without Tailwind",
        description: "Give style= a Python dict, with no classes to write: names like font_size, numbers in pixels, styles kept in constants and changed from state, and a warning when a name is misspelled.",
      },
      {
        id: "dark-mode",
        label: "Dark mode",
        description: "A page is light unless you say otherwise. theme() and set_theme() read and switch it, dark: classes give the dark look, and ThemeToggle is the switch ready-made. The choice is kept, and a dark page never flashes white.",
      },
      {
        id: "tutorials",
        label: "Tutorial: first component",
        description: "Build a counter with an increment and a reset button, compile it, and read exactly what spidder generates. About five minutes.",
      },
    ],
  },
  {
    group: "Guide",
    items: [
      {
        id: "components",
        label: "Components",
        description: "A component is a Python function decorated with @component. Its parameters are its props; its body declares state and returns the view.",
      },
      {
        id: "state",
        label: "State",
        description: "state(initial) declares a reactive value. Unpack it into the value and its setter; setting it updates only the nodes that show it.",
      },
      {
        id: "computed",
        label: "Computed values",
        description: "A plain assignment in a component body is a computed value: worked out from the values above it, kept up to date with no dependency list.",
      },
      {
        id: "elements",
        label: "Elements and attributes",
        description: "Import an element by its HTML tag name. Positional arguments are its children; keywords are classes, attributes, event handlers and keys.",
      },
      {
        id: "events",
        label: "Events",
        description: "A keyword starting with on_ binds the DOM event of that name: on_click listens for click, on_submit for submit, and so on.",
      },
      {
        id: "media",
        label: "Images, video and audio",
        description: "Show images with alt text and sizes, and play video and audio from state: paused=, current_time=, volume= and playback_rate=, with events that give the time, the length and what went wrong.",
      },
      {
        id: "forms",
        label: "Forms and input",
        description: "What a handler on a text field, select, checkbox, number input or file input receives: the control's value, never a browser event.",
      },
      {
        id: "accessibility",
        label: "Accessibility",
        description: "Apps that screen readers and keyboards can use: ARIA attributes, unique_id() for ids that tie elements together, and focus() to move the keyboard focus.",
      },
      {
        id: "conditionals",
        label: "Conditional rendering",
        description: "Show and hide parts of a view with Python's conditional expression. There is no separate API.",
      },
      {
        id: "lists",
        label: "Lists and keys",
        description: "A list comprehension in child position renders one row per item. Keys keep each row's identity when the list changes.",
      },
      {
        id: "helpers",
        label: "Helpers and constants",
        description: "Constants and plain functions at the top of a file keep logic out of the view. They compile to a JavaScript const and function.",
      },
      {
        id: "classes",
        label: "Classes",
        description: "Classes with __init__, methods, properties, one base class and dunder methods, dataclasses with methods, Enum, TypedDict and error classes, and why an object is changed only where no one else holds it.",
      },
    ],
  },
  {
    group: "Composition",
    items: [
      {
        id: "props",
        label: "Props",
        description: "A component's parameters are its props. Pass them as you call any Python function: by position, by keyword, or left to their default.",
      },
      {
        id: "children",
        label: "Children",
        description: "A parameter named children holds elements instead of a value, and the component places them wherever it likes in its view.",
      },
      {
        id: "callbacks",
        label: "Callbacks",
        description: "How a child tells its parent something: a parameter is a callback when its name starts with on_ or its type hint is Callable.",
      },
      {
        id: "builders",
        label: "Props that build elements",
        description: "Props that build elements for each row a component draws, such as a Delete button in every row of a table.",
      },
    ],
  },
  {
    group: "Time and data",
    items: [
      {
        id: "lifetime",
        label: "Lifetime",
        description: "Run code while a component is on the page: on_mount, on_cleanup, every and after, from when it appears to when it leaves.",
      },
      {
        id: "fetching",
        label: "Fetching data",
        description: "fetch(url) loads data from a server and gives live values: the data, loading and error, and reload to fetch again.",
      },
      {
        id: "sending",
        label: "Sending data",
        description: "post, put, patch and delete give a function that sends, and live values for what comes back. Nothing is sent until you call it.",
      },
      {
        id: "streaming",
        label: "Streaming",
        description: "stream= shows an answer while it is still arriving: an AI's reply as text that grows, or a long job's progress as a list of records, with a way to stop it.",
      },
      {
        id: "fastapi",
        label: "A FastAPI backend",
        description: "spidder api writes a type for each model and a function for each route's address, so a renamed field is marked in your code, not found by a visitor.",
      },
      {
        id: "uploads",
        label: "Files and uploads",
        description: "Pick or drop files, preview an image before it goes, and send files with progress and a way to cancel.",
      },
      {
        id: "server-tables",
        label: "Tables from your server",
        description: "Show a pandas DataFrame a page at a time: table_route answers from your server, sorted and searched, and DataTable shows it.",
      },
    ],
  },
  {
    group: "Apps",
    items: [
      {
        id: "imports",
        label: "Multiple files",
        description: "Split an app into files with ordinary Python imports, including from a shared folder outside the app. spidder follows them from the entry file and compiles each file once.",
      },
      {
        id: "shared-state",
        label: "Shared state",
        description: "state() at the top of a file is one value the whole app shares: a logged-in user, a cart, a theme. Any component imports it, shows it and sets it.",
      },
      {
        id: "saved-state",
        label: "Saved state",
        description: "saved_state() is state the browser keeps: a name, a chosen view or a cart is still there after a reload, on the next visit and in the app's other open tabs.",
      },
      {
        id: "pages",
        label: "Pages",
        description: "Router shows the page for the URL's path, from a table of paths and the components that draw them. Putting it online, with each page's HTML made ahead and its code loaded when it shows.",
      },
      {
        id: "javascript",
        label: "Calling JavaScript",
        description: "When spidder lacks something, such as a chart, a map or a payment form, declare a JavaScript function with @js and call it, or give it an element with use=.",
      },
      {
        id: "testing",
        label: "Testing",
        description: "Tests in Python: put a component on a page, act on it as a person would, and assert what it shows. spidder test runs them in a browser on your machine, with mock_fetch standing in for the server.",
      },
      {
        id: "release",
        label: "Release builds",
        description: "spidder build compiles an app into one minified file to ship, with only the parts of the runtime it uses.",
      },
      {
        id: "library",
        label: "Component library",
        description: "spidder.ui: ready-made components that look good with no styling of your own. A release build keeps only the ones you use.",
      },
    ],
  },
  {
    group: "Reference",
    items: [
      {
        id: "expressions",
        label: "Supported Python",
        description: "Everything the compiler accepts in a component today. Anything else is a compile error with a line number.",
      },
      {
        id: "python-semantics",
        label: "Python semantics",
        description: "Your code behaves as Python, not as the JavaScript it compiles to: truthiness, equality, sorting, formatting and negative indexes.",
      },
      {
        id: "stdlib",
        label: "Standard library",
        description: "Python's math, random, json, datetime, re, statistics, string, itertools and collections, compiled with CPython's answers and errors. What works, and what doesn't yet.",
      },
      {
        id: "errors",
        label: "Compiler errors",
        description: "Every compiler error names the file, line and column, points at the code, and usually suggests the fix. Real outputs, captured at build.",
      },
      {
        id: "check",
        label: "Checking an app",
        description: "spidder check reports every error and warning in an app and the files it imports, without building it: in the terminal, in CI, underlined in VS Code, or as JSON for an editor.",
      },
      {
        id: "cli",
        label: "CLI: spidder",
        description: "Every spidder command and option: new, dev, build, check, test, explain, and compiling a single file.",
      },
      {
        id: "security",
        label: "Security",
        description: "What spidder protects your app against, what stays your app's job, and how to report a problem.",
      },
      {
        id: "limitations",
        label: "Limitations",
        description: "What spidder doesn't support yet, and the known gaps in what it does.",
      },
      {
        id: "glossary",
        label: "Glossary",
        description: "The words these docs use, explained: signal, effect, surgical update, branch, ownership, key and more.",
      },
    ],
  },
] as const;

export type DocsSectionId = (typeof docsToc)[number]["items"][number]["id"];

/** Sections with a page of their own under app/docs/, instead of a body in docsContent. */
export const docsOwnPages = ["how-it-works"] as const satisfies readonly DocsSectionId[];

/** The sections docsContent writes, which the [section] route renders. */
export type DocsContentId = Exclude<DocsSectionId, (typeof docsOwnPages)[number]>;

export function isDocsContentId(id: DocsSectionId): id is DocsContentId {
  return !(docsOwnPages as readonly DocsSectionId[]).includes(id);
}

/** Every section, flattened, for lookups by id. */
export const docsSections: readonly { id: DocsSectionId; label: string; description: string }[] = docsToc.flatMap((g) => [...g.items]);

/** Where a section's page is: the first is /docs itself, the rest /docs/<id>. */
export function docsHref(id: DocsSectionId): string {
  return id === "overview" ? "/docs" : `/docs/${id}`;
}

/** The sidebar's list of pages. */
export const docsPagedToc = docsToc.map((g) => ({
  group: g.group,
  items: g.items.map((item) => ({ href: docsHref(item.id), label: item.label })),
}));

/** The group a section is in, for the eyebrow over its title. */
export function docsGroupOf(id: DocsSectionId): string {
  return docsToc.find((g) => g.items.some((item) => item.id === id))!.group;
}
