import { CodeBlock } from "@/components/docs/CodeBlock";
import { FramedExample } from "@/components/docs/FramedExample";
import { A, C, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("dark-mode");

export default async function Page() {
  const [article, inBody, unknown] = await Promise.all([
    readLearnDemo("article"),
    readError("set_theme_in_body"),
    readError("set_theme_unknown"),
  ]);

  return (
    <ChapterLayout
      slug="dark-mode"
      learn={[
        "give a page a dark look with Tailwind's dark: classes",
        "let its visitors switch with set_theme(), and read which theme shows with theme()",
        "where a page starts, and how the visitor's choice is kept",
        "swap your own switch for ThemeToggle, and test both themes",
      ]}
    >
      <Part id="idea" kind="concept" title="Light until you say otherwise">
        <P>
          Every page spidder makes is light to begin with. Making it dark takes two things: a dark look for each
          element, written with Tailwind&apos;s <C>dark:</C> classes, and a way for the visitor to switch, which is{" "}
          <C>set_theme()</C>. <C>theme()</C> tells your components which theme is showing, so a button can say what it
          will switch to.
        </P>
        <Definition term="The theme">
          Whether the page shows light or dark. It belongs to the whole page, not to a component: <C>theme()</C> reads
          it anywhere, and <C>set_theme(&quot;light&quot;)</C>, <C>set_theme(&quot;dark&quot;)</C> or{" "}
          <C>set_theme(&quot;auto&quot;)</C>, called in a handler, change it. <C>&quot;auto&quot;</C> follows the
          device&apos;s setting.
        </Definition>
      </Part>

      <Part id="build" kind="build" title="Build a page with a switch">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="article.py" code={article.python} />
          <List>
            <li>
              <C>dark</C> is worked out from <C>theme()</C>, so the button can say <Strong>Dark</Strong> on a light
              page and <Strong>Light</Strong> on a dark one.
            </li>
            <li>
              The click calls <C>set_theme</C> with the other one, as a setter takes the new value.
            </li>
            <li>
              Every colour has a <C>dark:</C> partner: <C>bg-white dark:bg-zinc-900</C>,{" "}
              <C>text-zinc-700 dark:text-zinc-300</C>, and so on.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Press <Strong>Dark</Strong>. The page turns dark, and the button now offers <Strong>Light</Strong>. The
            demo runs as a page of its own, because a switch inside this page would turn the whole site dark. The
            Light/Dark switch above it is the site&apos;s, and does the same from outside.
          </P>
          <FramedExample src="/live/learn/article/index.html" title="article.py, built and running" height={400} />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={article.explain} />
          <P>
            One wire: the button&apos;s text. Not one colour is written by the app. <C>set_theme</C> sets{" "}
            <C>data-theme</C> on <C>&lt;html&gt;</C>, and from there the browser picks the <C>dark:</C> classes&apos;
            CSS for every element at once. A whole page turns dark for one write of your own.
          </P>
        </Step>
      </Part>

      <Part id="classes" kind="concept" title="The dark look">
        <P>
          A <C>dark:</C> class applies while the page shows dark. That is spidder&apos;s meaning, not plain
          Tailwind&apos;s: a page that never chooses dark stays light, even on a phone set to dark. Give each colour
          you set its partner. These pairs go a long way:
        </P>
        <Table
          head={["For", "Light", "Dark"]}
          rows={[
            ["The page", <C key="a">bg-zinc-50</C>, <C key="b">dark:bg-zinc-950</C>],
            ["A card on it", <C key="a">bg-white</C>, <C key="b">dark:bg-zinc-900</C>],
            ["Headings", <C key="a">text-zinc-950</C>, <C key="b">dark:text-zinc-50</C>],
            ["Quieter text", <C key="a">text-zinc-500</C>, <C key="b">dark:text-zinc-400</C>],
            ["Borders and lines", <C key="a">border-zinc-200</C>, <C key="b">dark:border-zinc-800</C>],
          ]}
        />
        <P>
          <A href={chapterHref("library")}>spidder.ui</A>&apos;s components bring their own dark look, so they need no{" "}
          <C>dark:</C> classes. A picture, a logo, or what a <C>@js</C> widget draws stays as it is.
        </P>
      </Part>

      <Part id="kept" kind="concept" title="Where a page starts, and what is kept">
        <Table
          head={["", ""]}
          rows={[
            ["Before anyone chooses", <>The page shows the <C key="a">theme</C> setting under <C key="b">[tool.spidder]</C> in <C key="c">pyproject.toml</C>: <C key="d">&quot;light&quot;</C>, the default, <C key="e">&quot;dark&quot;</C>, or <C key="f">&quot;auto&quot;</C></>],
            ["After a visitor chooses", "Their choice, kept in their browser: the next visit starts in it, and the app's other open tabs switch with it"],
            ["Two apps on one address", <>Each keeps its own choice, under its title, so the apps you run with <C key="a">spidder dev</C> at localhost:8000 don&apos;t take each other&apos;s</>],
            ["The first paint", "Already in the right theme: a few lines at the top of the page set it before anything is drawn, so a dark page never flashes white"],
          ]}
        />
      </Part>

      <Part id="toggle" kind="build" title="Use ThemeToggle instead">
        <P>
          The button you wrote is common enough that <C>spidder.ui</C> has it: <C>ThemeToggle</C>, a moon on a light
          page and a sun on a dark one, that screen readers hear as a pressed or unpressed &quot;Dark theme&quot;
          button. Swap it in, and <C>dark</C> goes, since nothing else reads it:
        </P>
        <CodeBlock
          lang="python"
          title="article.py"
          code={`from spidder import article, blockquote, component, div, h1, header, p, span
from spidder.ui import ThemeToggle


@component
def Article():
    return div(
        header(
            span("Field Notes", className="font-semibold text-zinc-950 dark:text-zinc-50"),
            ThemeToggle(),
            className="flex items-center justify-between",
        ),
        ...
    )`}
        />
        <P>
          The <A href="/cookbook/light-dark-switch">light/dark switch recipe</A> uses both: a picture of each theme to
          pick from, and the <C>ThemeToggle</C> beside them. They stay in step because both read <C>theme()</C>.
        </P>
      </Part>

      <Part id="testing" kind="build" title="Test both themes">
        <P>
          A test starts light, whatever the setting or the machine, so it passes the same everywhere.{" "}
          <C>render(Article(), theme=&quot;dark&quot;)</C> starts it dark:
        </P>
        <CodeBlock
          lang="python"
          title="test_article.py"
          code={`from spidder.testing import click, render

from article import Article


def test_switches_to_dark():
    screen = render(Article())
    click(screen.find(role="button", name="Dark"))
    assert screen.find(role="button").text == "Light"


def test_starts_dark():
    screen = render(Article(), theme="dark")
    assert screen.find(role="button").text == "Light"`}
        />
        <P>
          <A href={chapterHref("testing")}>Testing</A> explains <C>render</C>, <C>find</C> and <C>click</C>.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "set_theme_in_body", label: "set_theme while the page is built", file: "set_theme_in_body.py", output: inBody },
              { id: "set_theme_unknown", label: "A theme that isn't one", file: "set_theme_unknown.py", output: unknown },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Setting the theme in the component&apos;s body.</Strong> The body runs once, to build the page. Set
            it in a handler; the theme a page starts in is the <C>theme</C> setting.
          </li>
          <li>
            <Strong>A theme of your own.</Strong> <C>set_theme</C> takes <C>&quot;light&quot;</C>,{" "}
            <C>&quot;dark&quot;</C> or <C>&quot;auto&quot;</C>. A look of your own is <C>dark:</C> classes, not a third
            theme.
          </li>
          <li>
            <Strong>Reading <C>theme()</C> at the top of a file.</Strong> <C>DARK = theme() == &quot;dark&quot;</C>{" "}
            outside a component would be worked out once, as the page loads, and never follow the theme again, so
            it is an error when you build. Read <C>theme()</C> in a component: <C>dark = theme() == &quot;dark&quot;</C>{" "}
            in its body updates.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A visitor's phone is set to dark. Your page has `dark:` classes and no `theme` setting. What do they see?",
              options: [
                { text: "The dark look, because the phone is dark" },
                { text: "The light look, until they choose dark", correct: true },
                { text: "Light text on white" },
              ],
              explanation: "A page starts as the `theme` setting says, light by default. `theme = \"auto\"` would follow the phone.",
            },
            {
              question: "Pressing Dark turns 30 elements dark. How many of them does the app write?",
              options: [
                { text: "All 30" },
                { text: "Only those with a `dark:` class" },
                { text: "None: the browser applies the `dark:` CSS once `<html>` says dark", correct: true },
              ],
              explanation: "`set_theme` sets `data-theme` on `<html>`. The colours are CSS; only what reads `theme()`, like the button's text, has a wire.",
            },
            {
              question: "The visitor picks dark and comes back tomorrow. What do they see?",
              options: [
                { text: "Light, as the setting says" },
                { text: "Dark, the theme they picked", correct: true },
              ],
              explanation: "The choice is kept in their browser, and set before the page is drawn.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A page is light unless you say otherwise: the <C>theme</C> setting, or the visitor&apos;s choice.</>,
            <><C>dark:</C> classes give the dark look; they apply while the page shows dark.</>,
            <><C>set_theme()</C> in a handler switches, and keeps the choice; <C>theme()</C> reads it in a component.</>,
            <>Switching writes only what reads <C>theme()</C>: the colours are CSS.</>,
            <><C>ThemeToggle</C> is the switch ready-made, and <C>render(..., theme=&quot;dark&quot;)</C> tests the dark side.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
