import Link from "next/link";
import type { ReactNode } from "react";
import { AccentPicker } from "@/components/docs/AccentPicker";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { FramedExample } from "@/components/docs/FramedExample";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Strong, Table } from "@/components/docs/prose";
import { componentDocs, componentsToc, type ComponentDoc } from "@/lib/components";
import { readDemo } from "@/lib/demos";
import { site } from "@/lib/site";

/** Render `code` spans and [links](/path) in a short string. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
        if (part.startsWith("`")) return <C key={i}>{part.slice(1, -1)}</C>;
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        return link ? <A key={i} href={link[2]}>{link[1]}</A> : part;
      })}
    </>
  );
}

/** Marks the version that added a component or prop. */
export function SinceTag({ since }: { since: string }) {
  return (
    <span
      title={since === site.nextVersion && site.nextVersion !== site.version ? `New in ${since}, not on PyPI yet` : `New in ${since}`}
      className="ml-2 inline-block rounded-full border border-venom/40 bg-venom/10 px-2 py-0.5 align-middle font-mono text-[11px] font-normal tracking-normal text-venom-bright"
    >
      {since}
    </span>
  );
}


/** The component's name as a page title: its name, what else it is called, and the version that added it. */
export function ComponentTitle({ doc }: { doc: ComponentDoc }) {
  return (
    <>
      <span className="font-mono">{doc.name}</span>
      {doc.alias && <span className="ml-3 align-middle text-[14px] font-normal tracking-normal text-silk-3">also called {doc.alias}</span>}
      {doc.since && <SinceTag since={doc.since} />}
    </>
  );
}

/** One component: what it is, a live preview, its code, and its props. */
export async function ComponentBody({ doc }: { doc: ComponentDoc }) {
  const code = await readDemo(`public/live/components/${doc.file}.py`);
  return (
    <>
      <P>
        <Inline text={doc.summary} />
      </P>
      {doc.use && (
        <>
          <H3>When to use it</H3>
          <P>
            <Inline text={doc.use.intro} />
          </P>
          <List>
            {doc.use.examples.map((e) => (
              <li key={e}>
                <Inline text={e} />
              </li>
            ))}
          </List>
          {doc.use.after.map((a) => (
            <P key={a}>
              <Inline text={a} />
            </P>
          ))}
        </>
      )}
      {doc.framed ? (
        <FramedExample src={`/live/components/${doc.file}/index.html`} title={`${doc.name}, live`} height={doc.frameHeight} />
      ) : (
        <LiveExample src={`/live/components/${doc.file}.js`} exportName={doc.exportName} light showWrites={false} wide={doc.wide} title={`${doc.name}, live`} />
      )}
      <CodeBlock code={code} lang="python" title={`${doc.file}.py`} />
      <h3 className="mt-8 mb-1 text-[16px] font-semibold tracking-tight text-silk">Props</h3>
      <Table
        head={["Prop", "Type", "Default", "Description"]}
        rows={doc.props.map((p) => [
          <span key="n" className="whitespace-nowrap">
            <C>{p.name}</C>
            {p.since && <SinceTag since={p.since} />}
          </span>,
          <span key="t" className="font-mono text-[12.5px] whitespace-nowrap text-silk-3">
            {p.type}
          </span>,
          p.default ? (
            <C key="d">{p.default}</C>
          ) : (
            <span key="d" className="text-[12.5px] font-medium text-venom-bright">
              required
            </span>
          ),
          <Inline key="x" text={p.description} />,
        ])}
      />
      {doc.notes.length > 0 && (
        <List>
          {doc.notes.map((n) => (
            <li key={n}>
              <Inline text={n} />
            </li>
          ))}
        </List>
      )}
      <Callout kind="tip" title={`Improve ${doc.name}`}>
        <P>
          Its source is{" "}
          <A href={`${site.componentsRepo}/blob/main/components/${doc.source ?? doc.file}.py`}>components/{doc.source ?? doc.file}.py</A>{" "}
          in <A href={site.componentsRepo}>spidder-dev/components</A>, and its preview is{" "}
          {doc.sitePreview ? (
            <>
              this site&apos;s{" "}
              <A href={`${site.siteRepo}/blob/main/apps/web/spidder/components/${doc.file}.py`}>spidder/components/{doc.file}.py</A>
            </>
          ) : (
            <A href={`${site.componentsRepo}/blob/main/previews/${doc.file}.py`}>previews/{doc.file}.py</A>
          )}
          . Working on it
          needs only <C>pip install spidder</C>. The <A href={`${site.componentsRepo}/blob/main/CONTRIBUTING.md`}>contributing guide</A>{" "}
          explains how.
        </P>
      </Callout>
    </>
  );
}

/** The introduction's three pages, as they were on the single page. */
export const componentsIntro: Record<"overview" | "usage" | "customise", { title: string; body: (count: number, newCount: number) => ReactNode }> = {
  overview: {
    title: "Overview",
    body: (count, newCount) => {
      const groups = componentsToc.slice(1);
      return (
        <>
                <P>
                  <C>spidder.ui</C> ships with spidder: there is nothing else to install. The components are ordinary
                  spidder components, written in the same Python you write, so the compiler checks every call. A prop a
                  component doesn&apos;t have, or a value of the wrong type, is an error at your line. A release build
                  includes only the components you use.
                </P>
                <div className="my-8 grid gap-6 sm:grid-cols-2">
                  {groups.map((g) => (
                    <div key={g.group}>
                      <p className="text-[11px] font-medium tracking-[0.12em] text-silk-3 uppercase">{g.group}</p>
                      <ul className="mt-2.5 flex flex-col gap-2">
                        {g.items.map((item) => (
                          <li key={item.id}>
                            <Link
                              href={`/components/${item.id}`}
                              className="group flex items-baseline justify-between gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 transition-colors hover:border-venom/40"
                            >
                              <span className="font-mono text-[14px] text-silk">
                                {item.label}
                                {componentDocs[item.id].since && (
                                  <span className="ml-2 font-mono text-[11px] text-venom-bright">{componentDocs[item.id].since}</span>
                                )}
                              </span>
                              <span className="truncate text-[12.5px] text-silk-3">{componentDocs[item.id].alias ?? ""}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <P>
                  They share one look: one accent colour (near-black unless you{" "}
                  <A href="/components/customise">set your own</A>), surfaces lifted by a hairline edge and two soft shadows, tinted
                  icon tiles, dark glass toasts, and key-cap shortcuts in menus. Motion is short and has a purpose: a sweep of light across a primary button, a switch that
                  springs, a dialog that settles into place. It all stops for people who ask their system to reduce
                  motion. Every control has a focus ring for keyboard users, the ARIA roles screen readers need, and
                  keyboard support: Escape closes a dialog or a menu, and the arrow keys move through a menu. Each one has a
                  light look and a dark one, and shows the dark one on a page that is dark (see{" "}
                  <A href="/docs/dark-mode">Dark mode</A>). The previews start light; the Light/Dark switch above each one
                  shows the other look.
                </P>
                <Callout kind="note" title="New in 0.23.8">
                  <P>
                    <A href="/components/data-chart">DataChart</A> is a bar chart that goes with a{" "}
                    <A href="/components/data-table">DataTable</A>: pressing a bar{" "}
                    <A href="/docs/server-tables#with-charts">shows its rows in the table</A>. The bars of a{" "}
                    <A href="/components/bar-chart">BarChart</A> can be pressed too. They are in spidder-ui 0.15.5, which
                    spidder 0.23.8 installs: <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.23.7">
                  <P>
                    People can <A href="/docs/server-tables#hide">hide the columns</A> of a{" "}
                    <A href="/components/data-table">DataTable</A> that they don&apos;t need. It is in spidder-ui 0.15.4, which
                    spidder 0.23.7 installs: <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.23.6">
                  <P>
                    People can <A href="/docs/server-tables#pick">pick rows</A> in a{" "}
                    <A href="/components/data-table">DataTable</A> and act on all of them with one button. It is in spidder-ui
                    0.15.3, which spidder 0.23.6 installs: <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.23.5">
                  <P>
                    A <A href="/components/data-table">DataTable</A> can keep{" "}
                    <A href="/docs/server-tables#link">what it is showing in the page&apos;s link</A>. It is in spidder-ui
                    0.15.2, which spidder 0.23.5 installs: <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.23.3">
                  <P>
                    A column of a <A href="/components/data-table">DataTable</A> can draw a{" "}
                    <A href="/docs/server-tables#charts">small chart</A> in each row, and{" "}
                    <A href="/components/chart-cell">ChartCell</A> draws one in a <C>Table</C>. They are in spidder-ui 0.15.1,
                    which spidder 0.23.3 installs: <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.23.2">
                  <P>
                    <A href="/components/data-table">DataTable</A> has <A href="/docs/server-tables#filters">filters</A>, and
                    a row of <A href="/docs/server-tables#totals">totals</A>. They are in spidder-ui 0.15.0, which spidder
                    0.23.2 installs: <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.23.1">
                  <P>
                    <A href="/components/data-table">DataTable</A> shows rows that stay on your server, a page at a time, and
                    a column of a <A href="/components/table">Table</A> can have a <C>format</C>. They are in spidder-ui
                    0.14.0, which spidder 0.23.1 installs: <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.22.1">
                  <P>
                    Every component has a dark look, and <A href="/components/theme-toggle">ThemeToggle</A> is a button that
                    turns the page dark and light again. They are in spidder-ui 0.13.0, which spidder 0.22.1 installs:{" "}
                    <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.8.1">
                  <P>
                    <A href="/components/file-picker">FilePicker</A> for one file and{" "}
                    <A href="/components/multi-file-picker">MultiFilePicker</A> for several: picked or dropped, with
                    previews, type and size checks, and an upload bar for <C>post</C>&apos;s progress.{" "}
                    <A href="/components/file-thumbnail">FileThumbnail</A> shows a picked file anywhere else. They are in
                    spidder-ui 0.3.1, which needs spidder 0.8.0 or newer: <C>pip install -U spidder</C> brings both. See{" "}
                    <A href="/docs/learn/uploads">Files and uploads</A> to learn the sending side.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.7.0">
                  <P>
                    <A href="/components/table">Table</A> takes <C>cell=</C>, a lambda that puts your own elements in its
                    cells, such as a Remove button in each row, and <C>TableCell</C> shows the table&apos;s own cell beside
                    them. <A href="/components/checkbox">Checkbox</A> takes <C>disabled=</C>. They are in spidder-ui 0.2.0,
                    which needs spidder 0.7.0: <C>pip install -U spidder spidder-ui</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="New in 0.4.0">
                  <P>
                    The components and props marked{" "}
                    <span className="font-mono text-[12.5px] text-venom-bright">0.4.0</span>, this look, the accent
                    setting and <C>className=</C> are new in 0.4.0. 0.3.0 had the other {count - newCount} components,
                    in a plainer slate style. Upgrade with <C>pip install -U spidder</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="A package of their own, from 0.5.0">
                  <P>
                    The components are their own package, <A href="https://pypi.org/project/spidder-ui/">spidder-ui</A>,
                    and <C>pip install spidder</C> installs it. <C>pip install -U spidder-ui</C> updates the components
                    without waiting for a new spidder, and <C>spidder --version</C> names the version your app uses.{" "}
                    <C>from spidder_ui import Button</C> works too: it is the same module as <C>spidder.ui</C>.
                  </P>
                </Callout>
                <Callout kind="note" title="Developed in the open">
                  <P>
                    The components have their own public repository, <A href={site.componentsRepo}>spidder-dev/components</A>:
                    one Python file each, a preview of each, and a playground that shows them all. Fixes, new variants and
                    new components are welcome, and working on one needs only <C>pip install spidder</C>. The{" "}
                    <A href={`${site.componentsRepo}/blob/main/CONTRIBUTING.md`}>contributing guide</A> explains how. A
                    change merged there ships in the next release of the components.
                  </P>
                </Callout>
        </>
      );
    },
  },
  usage: {
    title: "Using a component",
    body: () => {
      return (
        <>
                <P>Import the ones you need from <C>spidder.ui</C> and call them like any other component:</P>
                <CodeBlock
                  lang="python"
                  title="app.py"
                  code={`from spidder import component, state, div
from spidder.ui import Button, Card, TextField


@component
def Signup():
    email, set_email = state("")

    return Card(
        "Join the beta",
        div(
            TextField(email, on_input=set_email, label="Email"),
            Button("Sign up", on_click=lambda: set_email("")),
            className="flex flex-col gap-3",
        ),
        description="We'll email you when it's ready.",
    )
`}
                />
                <Callout kind="tip" title="Pass a setter straight in">
                  <P>
                    A callback prop that gives a value accepts a setter: <C>on_input=set_email</C> is short for{" "}
                    <C>on_input=lambda text: set_email(text)</C>. For one that gives no value, such as a button&apos;s{" "}
                    <C>on_click</C>, write the lambda with the value to set: <C>on_click=lambda: set_email(&quot;&quot;)</C>.
                  </P>
                </Callout>
                <P>
                  <Strong>Styles.</Strong> The components are styled with Tailwind classes. <C>spidder dev</C> and{" "}
                  <C>spidder build</C> handle that for you, and a build includes only the CSS the components you use
                  need. See <A href="/docs/styling">Styling with Tailwind</A>.
                </P>
                <P>
                  <Strong>Learn more.</Strong> The tutorial&apos;s <A href="/docs/learn/library">component library</A>{" "}
                  chapter builds a settings page from these components, and{" "}
                  <A href="/docs/learn/fetching">Loading data with fetch</A> uses <C>AsyncView</C> and <C>Toast</C>.
                </P>
        </>
      );
    },
  },
  customise: {
    title: "Making it yours",
    body: () => {
      return (
        <>
                <P>
                  Two settings make the library yours, and neither needs a stylesheet: <Strong>one accent colour</Strong>{" "}
                  for every component, set once for the project, and <Strong>
                    <C>className=</C>
                  </Strong>{" "}
                  on any one component, to change just that call. Both are new in 0.4.0.
                </P>

                <H3>The accent</H3>
                <P>
                  The accent is the colour of primary buttons, ticked checkboxes, switches that are on, focus rings,
                  progress bars and the dots of a loading spinner. It is near-black unless you set it in your
                  project&apos;s <C>pyproject.toml</C>:
                </P>
                <AccentPicker showSetting className="my-6" />
                <P>
                  Pick a swatch and every preview on this page changes, because the previews read the same CSS variable,{" "}
                  <C>--color-accent</C>, that the setting writes. The library&apos;s lighter, darker and soft shades are
                  mixed from it, so a hover state or a soft button always matches.
                </P>
                <Table
                  head={["You write", "What it means"]}
                  rows={[
                    [<C key="a">accent = &quot;blue-600&quot;</C>, <>A Tailwind colour: a hue and a shade from 50 to 950.</>],
                    [<C key="a">accent = &quot;#2563eb&quot;</C>, <>Any CSS colour: hex, <C key="b">rgb(...)</C>, <C key="c">oklch(...)</C> and the rest.</>],
                    ["Nothing", "Near-black, Tailwind's zinc-900."],
                    [<C key="a">{`accent = "red; }"`}</C>, <>Refused: <C key="b">spidder build</C> stops with an error, and <C key="c">spidder dev</C> warns and keeps the default. A value that isn&apos;t a colour never reaches the CSS.</>],
                  ]}
                />
                <P>
                  <C>spidder new</C> writes the line for you, commented out. <C>spidder dev</C> and <C>spidder build</C>{" "}
                  both read it, so development looks like production.
                </P>

                <H3>
                  <C>className=</C> on any component
                </H3>
                <P>
                  Every component takes <C>className</C>. Pass Tailwind classes and they go on the element you would want
                  to restyle: the outer element of most components, the text box of a <C>TextField</C> or{" "}
                  <C>Select</C>, the panel of a <C>Dialog</C>, the button of a <C>Menu</C>. Each component&apos;s props
                  table below says where.
                </P>
                <LiveExample src="/live/components/class_name.js" exportName="ClassNameDemo" light showWrites={false} title="className=, live" />
                <CodeBlock
                  lang="python"
                  code={`Button("Subscribe", className="bg-emerald-600 rounded-full px-6")   # a green pill
TextField(email, on_input=set_email, className="h-12 rounded-full px-5")
Card("Made yours", className="p-8 ring-2 ring-amber-400")
Badge("New", tone="amber", className="uppercase tracking-wider")`}
                />

                <H3>Yours win, and nothing is left fighting</H3>
                <P>
                  Simply adding your classes after the component&apos;s wouldn&apos;t work. With{" "}
                  <C>bg-zinc-900 bg-emerald-600</C> on one element, Tailwind decides which wins by the order it wrote its
                  CSS in, not the order of your classes. So spidder <Strong>merges</Strong>: where one of your classes sets
                  what one of the component&apos;s sets, under the same variants such as <C>hover:</C>, the
                  component&apos;s is dropped. Type your own classes below and watch the merge:
                </P>
                <LiveExample src="/live/components/merge.js" exportName="MergeDemo" light showWrites={false} title="merge_classes, live" />
                <Callout kind="note" title="The merge is real; the paint may not be">
                  The merged list above comes from spidder&apos;s own runtime, whatever you type. This page can only paint
                  classes its stylesheet already has, though, so a class nothing on the site uses won&apos;t show on the
                  button. In your app, <C>spidder build</C> generates CSS for every class you write.
                </Callout>
                <P>The rules, each checked by the compiler&apos;s tests in both the development and release runtime:</P>
                <Table
                  head={["Ours", "Yours", "Result", "Why"]}
                  rows={[
                    [<C key="a">px-3 bg-zinc-900 text-white</C>, <C key="b">bg-blue-600</C>, <C key="c">px-3 text-white bg-blue-600</C>, "A background replaces ours"],
                    [<C key="a">text-sm text-zinc-900</C>, <C key="b">text-red-600</C>, <C key="c">text-sm text-red-600</C>, "A text colour leaves the text size"],
                    [<C key="a">text-sm text-zinc-900</C>, <C key="b">text-lg</C>, <C key="c">text-zinc-900 text-lg</C>, "A text size leaves the colour"],
                    [<C key="a">hover:bg-zinc-50 bg-white</C>, <C key="b">bg-black</C>, <C key="c">hover:bg-zinc-50 bg-black</C>, "Variants are separate"],
                    [<C key="a">hover:bg-zinc-50 bg-white</C>, <C key="b">hover:bg-red-50</C>, <C key="c">bg-white hover:bg-red-50</C>, "A variant replaces the same variant"],
                    [<C key="a">px-3 py-2</C>, <C key="b">p-4</C>, <C key="c">p-4</C>, "Padding replaces both directions"],
                    [<C key="a">p-6</C>, <C key="b">px-2</C>, <C key="c">p-6 px-2</C>, "A narrower one only adds"],
                    [<C key="a">w-9 h-9 rounded-full</C>, <C key="b">size-12</C>, <C key="c">rounded-full size-12</C>, "Size replaces width and height"],
                    [<C key="a">ring-1 ring-zinc-950/10</C>, <C key="b">ring-2</C>, <C key="c">ring-zinc-950/10 ring-2</C>, "Ring width leaves ring colour"],
                    [<C key="a">font-medium font-sans</C>, <C key="b">font-bold</C>, <C key="c">font-sans font-bold</C>, "Weight leaves the family"],
                    [<C key="a">flex items-center</C>, <C key="b">hidden</C>, <C key="c">items-center hidden</C>, "Display replaces display"],
                    [<C key="a">bg-linear-to-b from-zinc-700 to-zinc-900</C>, <C key="b">from-sky-400 to-blue-600</C>, <C key="c">bg-linear-to-b from-sky-400 to-blue-600</C>, "Gradient stops replace ours"],
                    [<C key="a">text-xs</C>, <C key="b">!text-base</C>, <C key="c">!text-base</C>, "The important mark still matches"],
                    [<C key="a">px-3 bg-white dark:bg-zinc-900</C>, <C key="b">bg-amber-50</C>, <C key="c">px-3 bg-amber-50</C>, "A colour replaces ours in dark too, from 0.22.1"],
                    [<C key="a">px-3 bg-white dark:bg-zinc-900</C>, <C key="b">bg-amber-50 dark:bg-amber-950</C>, <C key="c">px-3 bg-amber-50 dark:bg-amber-950</C>, "Unless you give dark its own"],
                  ]}
                />

                <H3>In dark</H3>
                <P>
                  On a page that shows dark (see <A href="/docs/dark-mode">Dark mode</A>), the components take their dark
                  look by themselves. The default near-black accent turns near-white there, with near-black text on it, so a
                  primary button still stands out. An <C>accent</C> you set keeps its colour in dark, and its soft and text
                  shades are mixed against the dark page instead of white. A <C>className=</C> colour of yours replaces the
                  component&apos;s in both themes, as the last two rows above show: add a <C>dark:</C> class to give dark
                  one of its own.
                </P>

                <H3>The same for your own components</H3>
                <P>
                  The library does this with <C>merge_classes</C>, and you can import it from <C>spidder</C> for your own
                  components, so they take <C>className=</C> the same way:
                </P>
                <CodeBlock
                  lang="python"
                  title="ui.py"
                  code={`from spidder import component, merge_classes, span


@component
def Pill(label: str, className: str = ""):
    return span(label, className=merge_classes("rounded-full bg-zinc-100 px-3 py-1 text-sm", className))


Pill("Draft")                                   # grey
Pill("Live", className="bg-emerald-100 px-4")   # green, wider: bg-zinc-100 and px-3 are dropped`}
                />
                <List>
                  <li>
                    <C>merge_classes(ours, yours)</C> takes two strings and returns one. With <C>yours</C> empty it returns{" "}
                    <C>ours</C> unchanged.
                  </li>
                  <li>
                    It works from the class names, by Tailwind&apos;s conventions: colours, sizes, spacing, borders,
                    rings, shadows, gradients and the rest. A class of yours that sets nothing of ours is simply added.
                  </li>
                  <li>
                    It ships in an app that passes <C>className=</C> to a library component, and costs about 2 KB of
                    its bundle, gzipped. An app that restyles nothing leaves it out. (Before 0.18.2, an app with a
                    file picker had it anyway: the pickers restyled their own parts with it.)
                  </li>
                </List>
        </>
      );
    },
  },
};
