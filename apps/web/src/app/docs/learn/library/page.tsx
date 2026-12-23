import type { ReactNode } from "react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo, readError, readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex, type ChapterSlug } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("library");

type Size = { development: number; release: number };

function Ch({ slug }: { slug: ChapterSlug }) {
  return <A href={chapterHref(slug)}>chapter {chapterIndex(slug) + 1}</A>;
}

const components: [string, string, ReactNode][] = [
  ["Button", "label, on_click, variant, size, disabled, type, icon, loading, end_icon, expanded, popup, id", <>An action. <C key="a">variant</C> is primary, secondary, soft, danger, ghost or beam; <C key="b">size</C> is sm, md or lg. <C key="c">loading=True</C> shows a spinner.</>],
  ["Badge", "label, tone, dot", <>A small status label. <C key="a">tone</C> is slate, green, amber, red, blue or indigo.</>],
  ["Avatar", "name, size", "A person's initials in a circle, always the same colour for the same name."],
  ["Page", "title, *content, lang, embedded", <>A whole page that looks finished with no classes: the title, a readable column, even spacing. New in 0.20.6.</>],
  ["Card", "title, *content, description, icon, highlight", "A panel, with an optional title, description and icon."],
  ["Stack", "*content, gap, horizontal, justify", <>Spaces its children in a column, or a row with <C key="a">horizontal=True</C>.</>],
  ["Icon", "name, size", <>One of 37 icons, such as <C key="a">&quot;check&quot;</C> or <C key="b">&quot;trash&quot;</C>.</>],
  ["TextField", "value, on_input, label, placeholder, type, hint, error, icon, id, autocomplete, on_blur", <>A text box. <C key="a">on_input</C> receives the text; <C key="b">error</C> turns it red.</>],
  ["Checkbox", "checked, on_change, label, description, disabled", <>Yes or no. Clicking the label toggles it too. <C key="a">on_change</C> receives a bool; <C key="b">disabled</C> locks it.</>],
  ["Switch", "checked, on_change, label, description, disabled", <>On or off, announced to screen readers as a switch. <C key="a">disabled</C> locks it (new in 0.10.0).</>],
  ["Select", "value, options, on_change, label", <>One of a list of strings. <C key="a">on_change</C> receives the one picked.</>],
  ["Textarea", "value, on_input, label, placeholder, hint, error, rows, max_length, autogrow, variant, disabled", <>Longer text, with a character count for <C key="a">max_length</C>, and a box that can grow with its text. New in 0.18.1.</>],
  ["RadioGroup", "options, value, on_change, label, variant, columns, disabled", <>One of a few choices, shown at once, as a list or as tiles with descriptions. New in 0.18.1.</>],
  ["Slider", "value, on_input, label, min, max, step, suffix, variant, disabled", <>A number in a range, dragged or moved with the arrow keys. New in 0.18.1.</>],
  ["Combobox", "options, value, on_change, label, placeholder, empty, variant", <>One of many options, found by typing part of it. New in 0.18.1.</>],
  ["DatePicker", "value, on_change, label, placeholder, min, max, monday_first, variant", <>A day from a calendar, as an ISO string such as <C key="a">&quot;2026-12-20&quot;</C>. New in 0.18.1.</>],
  ["FilePicker", "file, on_change, label, accept, hint, max_size, uploading, progress, error, disabled", <>One file, picked or dropped, checked against <C key="a">accept</C> and <C key="b">max_size</C>, with a preview and an upload bar. New in 0.8.1: <Ch key="c" slug="uploads" />.</>],
  ["MultiFilePicker", "files, on_change, label, accept, hint, max_size, max_files, view, uploading, progress, error, disabled", <>Several files, as a list or a grid of tiles, with the same checks, no repeats, and <C key="a">max_files</C>. New in 0.8.1.</>],
  ["FileThumbnail", "file, size", "A picked file's picture: the image itself, or a page with its extension. New in 0.8.1."],
  ["Tabs", "tabs, selected, on_select, *content, variant", <>A row of tabs. Pass the selected tab&apos;s content after <C key="a">on_select</C> and it shows in a panel tied to its tab.</>],
  ["Accordion", "items, multiple, default_open, level, variant", "Sections, such as questions and answers, each opened by its title. New in 0.18.1."],
  ["Dialog", "title, on_close, *content, description, size, icon, tone", "A window over the page. Focus stays inside until it closes."],
  ["Drawer", "title, on_close, *content, description, side, size, variant", <>A panel that slides in from an edge, with <C key="a">DrawerFooter</C> for its actions. New in 0.18.1.</>],
  ["Tooltip", "text, *content, side, shortcut, variant", "A short label beside a control, on hover or keyboard focus. New in 0.18.1."],
  ["Menu", "label, items, on_select, align, variant, icon", "A button that opens a list of actions, driven by mouse or keyboard."],
  ["Table", "columns, rows, empty, striped, cell, label, page_size", <>Rows of dicts under labelled columns, with avatar and badge columns. Click a header to sort. <C key="a">cell</C> puts your own elements in cells: the next chapter. <C key="b">page_size</C> shows the rows a page at a time.</>],
  ["Pagination", "page, pages, on_change, variant, siblings, label", "Moves between the pages of a long list. New in 0.18.1."],
  ["Alert", "title, *content, tone", "A message: info, success, warning or error."],
  ["Progress", "value, label, tone", "A progress bar from 0 to 100, with the percentage."],
  ["Skeleton", "width, height, round", "A shimmering placeholder in the shape of content still loading."],
  ["Spinner", "label, size, variant", "A spinning indicator for while something loads. Screen readers announce the label."],
  ["Toast", "message, on_close, seconds, tone, title", <>A message in the corner that closes itself after <C key="a">seconds</C>, or with its close button.</>],
  ["AsyncView", "loading, error, *content, label, on_retry", <>A Spinner while loading, an Alert on error, the content once loaded: made for <C key="a">fetch</C>.</>],
];

export default async function Page() {
  const [settings, oneButton, sizesJson, libTypo, libProp, libArity] = await Promise.all([
    readLearnDemo("settings"),
    readLearnDemo("one_button"),
    readDemo("public/live/learn/release/sizes.json"),
    readError("lib_typo"),
    readError("lib_prop"),
    readError("lib_arity"),
  ]);
  const sizes = JSON.parse(sizesJson) as Record<"counter" | "one_button" | "settings", Size>;
  const bytes = (n: number) => `${n.toLocaleString("en-US")} B`;

  return (
    <ChapterLayout
      slug="library"
      learn={[
        "import ready-made components from spidder.ui instead of styling your own",
        "know the thirty-nine components and the props each one takes",
        "build a settings page with tabs, fields, a switch and an alert, without a single class of your own",
        "see that a release build ships only the library components you use",
      ]}
    >
      <Part id="what" kind="concept" title="Components you don't have to style">
        <P>
          Every demo so far has carried long <C>className</C> strings: colours, padding, borders, rounded corners. That is
          fine for learning, and tiring for building. Most apps need the same few things: buttons, text boxes, panels,
          tabs. So spidder comes with them. Each one is on the <A href="/components">Components</A> page, live, with
          every prop.
        </P>
        <Definition term="Component library">
          Ready-made components you import instead of writing and styling your own. spidder&apos;s is{" "}
          <C>spidder.ui</C>.
        </Definition>
        <CodeBlock lang="python" code={`from spidder.ui import Button, Card, TextField`} />
        <P>
          There is nothing special about these components. <C>spidder.ui</C> is one Python file of ordinary components,
          written in exactly the Python you have learned in this course. It ships inside the compiler, so the import works
          wherever <C>spidder</C> is installed, and it is compiled together with your app, like your own files in{" "}
          <Ch slug="files" />.
        </P>
        <P>That has three consequences you already know how to use:</P>
        <List>
          <li>
            <Strong>Every call is checked.</Strong> A prop <C>Button</C> doesn&apos;t have is a compile error at your
            line, as in <Ch slug="props" />.
          </li>
          <li>
            <Strong>Values and callbacks work as before.</Strong> <C>TextField</C> takes a <C>value</C> and an{" "}
            <C>on_input</C>, exactly like the <C>input</C> in <Ch slug="forms" />.
          </li>
          <li>
            <Strong>Wires go into them.</Strong> A changing prop passed to a library component carries on as that
            component&apos;s own wires.
          </li>
        </List>
      </Part>

      <Part id="components" kind="concept" title={`The ${components.length} components`}>
        <Table
          head={["Component", "Props", "For"]}
          rows={components.map(([name, props, body]) => [<C key="n">{name}</C>, <span key="p" className="font-mono text-[12.5px]">{props}</span>, body])}
        />
        <Callout kind="note" title="Seven of them are new in 0.4.0">
          <C>Avatar</C>, <C>Icon</C>, <C>Dialog</C>, <C>Menu</C>, <C>Table</C>, <C>Progress</C> and <C>Skeleton</C>, and
          the newer props such as <C>icon</C>, <C>loading</C>, <C>error</C> and <C>description</C>, are new in 0.4.0.
          If you have 0.3.0, which had the other thirteen, upgrade with <C>pip install -U spidder</C>. The{" "}
          <A href="/components">Components</A> page marks each one.
        </Callout>
        <P>
          Each component&apos;s first parameters can be passed by position, like <C>Button(&quot;Save&quot;)</C> or{" "}
          <C>TextField(name, on_input=...)</C>. Everything else has a default, so you pass only what you want to change.
        </P>
        <P>
          <C>*content</C> is what a component holds, passed after those first parameters, as an element takes its
          children: <C>{'Card("Plan", p("Up to 5 people"), Button("Upgrade"))'}</C>. The settings after it go by name.{" "}
          <C>children=[...]</C> passes the same content by name. From 0.20.6, with spidder-ui 0.11.0.
        </P>
        <P>
          The last three are about time and data. <C>Toast</C> closes itself with a timer, and <C>AsyncView</C> shows the
          values <C>fetch</C> gives. They come alive in <Ch slug="lifetime" /> and <Ch slug="fetching" />, where you meet
          timers and fetching.
        </P>
        <H3>One look, by default</H3>
        <P>
          The components share one look (one accent colour you can set, soft shadows, tinted icon tiles and short,
          purposeful motion, with green, amber and red for meaning), so a page built from them looks consistent without
          any work. The motion stops for people who ask their system to reduce it. Keyboard users get visible
          focus rings and keys that work: Escape closes a dialog or a menu, and the arrow keys move through a menu.
          Screen readers are told what each control is.
        </P>
        <Definition term="ARIA">
          Attributes that tell screen readers what an element is and what state it is in. <C>Switch</C> is a button to the
          browser; <C>role=&quot;switch&quot;</C> and <C>aria-checked</C> tell a screen reader it is a switch and whether
          it is on.
        </Definition>
      </Part>

      <Part id="build" kind="build" title="Build a settings page">
        <Step n={1} title="Write it">
          <P>
            Two tabs, a name field and a theme select on one, a checkbox and a switch on the other, and Save and Reset
            buttons. The only <C>className</C> is the outer width:
          </P>
          <CodeBlock lang="python" title="settings.py" code={settings.python} />
          <List>
            <li>
              <C>Tabs</C> only shows the tabs. Which <C>Card</C> appears is your own conditional, on <C>tab</C>.
            </li>
            <li>
              Every change also calls <C>set_saved(False)</C>, in a tuple, so the badge turns back to
              &quot;unsaved&quot;.
            </li>
            <li>
              <C>Alert</C> appears only after Save, with the name in it: a conditional with <C>None</C> on the other side.
            </li>
          </List>
        </Step>
        <Step n={2} title="Try it">
          <P>Change the name, switch tabs, flip the switch, then Save.</P>
          <LiveExample src="/live/learn/settings.js" exportName="Settings" light title="settings.py, compiled and running" />
          <Callout kind="note" title="Light pages only, for now">
            The library has one theme, made for a light page. That is why this demo sits on a light background. There is
            no dark mode yet.
          </Callout>
        </Step>
        <Step n={3} title="See the wires">
          <WireMap explain={settings.explain} />
          <P>
            Almost every wire is a <Strong>prop wire</Strong> into a library component, and the report says where each
            sits: <C>name</C>&apos;s wire into <C>TextField</C> exists only while the Profile card shows, inside{" "}
            <C>Card</C>&apos;s children, inside <C>Stack</C>&apos;s. Typing a name writes the field, and turns the badge
            back to &quot;unsaved&quot;. Nothing else.
          </P>
        </Step>
      </Part>

      <Part id="release" kind="concept" title="Only what you use is shipped">
        <P>
          A library is only worth importing if it doesn&apos;t make every app carry all of it. A release build (
          <Ch slug="release" />) follows your component calls from the entry file, across files and into{" "}
          <C>children</C>, and keeps only the components it reaches.
        </P>
        <CodeBlock lang="python" title="one_button.py" code={oneButton.python} />
        <Table
          head={["App", "Release bundle, gzipped"]}
          rows={[
            ["The counter, with a plain button", bytes(sizes.counter.release)],
            [<>The same counter, with <C key="a">Button</C> from the library</>, bytes(sizes.one_button.release)],
            ["The settings page, using ten of the components", bytes(sizes.settings.release)],
          ]}
        />
        <P>
          Using <C>Button</C> adds about {bytes(sizes.one_button.release - sizes.counter.release)}: the button and its
          classes, the <C>Spinner</C> and <C>Icon</C> it draws with, the icons&apos; shapes, and the parts of the
          runtime they call. None of the other components comes along, and none of the plain helper functions
          the library keeps beside them, such as the file pickers&apos; type and size checks: a release build keeps a
          helper only when something it ships calls it. (Before 0.8.2 it kept them all, about 4 KB more.)
          Restyling one with <C>className=</C> adds about 2 KB more, for merging your classes with the
          component&apos;s; an app that restyles nothing leaves that out.
        </P>
      </Part>

      <Part id="styling" kind="concept" title="Styling: what you need to know">
        <List>
          <li>
            <Strong>The library uses Tailwind classes.</Strong> <C>spidder dev</C> loads Tailwind for you, so the
            components look right while you work, and <C>spidder build</C> writes the CSS they need into{" "}
            <C>dist/styles.css</C>, with nothing for the components you don&apos;t use.
          </li>
          <li>
            <Strong>One accent for everything.</Strong> Primary buttons, ticked boxes, switches, focus rings and
            progress bars share one colour, near-black unless you set <C>accent = &quot;blue-600&quot;</C> (or any CSS
            colour) under <C>[tool.spidder]</C> in <C>pyproject.toml</C>.
          </li>
          <li>
            <Strong>
              <C>className=</C> restyles one call.
            </Strong>{" "}
            Every component takes it. Your classes are merged over the component&apos;s: one that sets what the
            component sets replaces it, and the rest are added.
          </li>
          <li>
            <Strong>Still not what you want?</Strong> Write your own: it is the same Python. Give it a{" "}
            <C>className</C> parameter and pass it through <C>merge_classes</C> from <C>spidder</C>, and it restyles
            the same way.
          </li>
          <li>
            <Strong>It is still growing.</Strong> Selecting rows in a <C>Table</C>, submenus, and menu items that can be disabled aren&apos;t in it yet.
          </li>
        </List>
      </Part>

      <Part id="yours" kind="build" title="Make it yours">
        <P>
          Give the settings page a blue accent and a rounder Save button, without touching the library:
        </P>
        <Step n={1} title="Set the accent">
          <CodeBlock
            lang="bash"
            title="pyproject.toml"
            code={`[tool.spidder]
entry = "app.py"
accent = "blue-600"`}
          />
          <P>
            The next <C>spidder dev</C> reload draws the tabs&apos; focus rings, the switch and the Save button in blue.
            Nothing in <C>settings.py</C> changes.
          </P>
        </Step>
        <Step n={2} title="Restyle one call">
          <CodeBlock lang="python" code={`Button("Save", on_click=lambda: set_saved(True), className="rounded-full px-6")`} />
          <P>
            <C>rounded-full</C> replaces the button&apos;s own <C>rounded-lg</C>, and <C>px-6</C> its{" "}
            <C>px-3.5</C>. Everything else about the button stays: its colour, its focus ring, its sweep of light.
          </P>
        </Step>
        <Callout kind="tip" title="See it live">
          The <A href="/components/customise">Components page</A> has an accent picker that recolours every preview,
          and a box where you type classes and watch the merge happen.
        </Callout>
        <P>Both are new in 0.4.0.</P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "lib_typo", label: "A misspelled component", file: "lib_typo.py", output: libTypo },
              { id: "lib_prop", label: "A prop it doesn't have", file: "lib_prop.py", output: libProp },
              { id: "lib_arity", label: "A handler without its value", file: "lib_arity.py", output: libArity },
            ]}
          />
        </div>
        <P>
          The messages list what the library does have: its components, or a component&apos;s parameters. The third
          one is the easiest to make: <C>TextField</C>&apos;s <C>on_input</C> is typed <C>Callable[[str], None]</C>, so
          its lambda must take the text.
        </P>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "What is `spidder.ui`, underneath?",
              options: [
                { text: "A JavaScript library bundled with the runtime" },
                { text: "A Python file of ordinary spidder components, compiled with your app", correct: true },
                { text: "A set of CSS classes" },
              ],
              explanation: "It is written in the same Python you write, so its calls are checked and its props carry wires like any component's.",
            },
            {
              question: "Your app uses only `Button` from the library. What does the release bundle contain?",
              options: [
                { text: "Every library component" },
                { text: "`Button`, and none of the others", correct: true },
                { text: "Nothing from the library: it loads at run time" },
              ],
              explanation: "A release build keeps only the components your calls reach.",
            },
            {
              question: "`Tabs([\"A\", \"B\"], tab, on_select=...)`. How does the content change when a tab is clicked?",
              options: [
                { text: "Tabs shows the matching content itself" },
                { text: "You write a conditional on `tab`, which `on_select` sets", correct: true },
                { text: "The page reloads with the new tab" },
              ],
              explanation: "Tabs only shows the tabs and reports the one clicked. Showing content is an ordinary conditional.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>from spidder.ui import Button, Card, TextField</C> gives you thirty-nine styled, accessible components.
            </>,
            <>They are ordinary spidder components: calls are checked, props carry wires, callbacks work as in your own.</>,
            <>A release build ships only the library components your app reaches.</>,
            <>Styled with Tailwind: one accent in <C key="a">pyproject.toml</C>, and <C key="b">className=</C> on any call. No dark mode yet.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
