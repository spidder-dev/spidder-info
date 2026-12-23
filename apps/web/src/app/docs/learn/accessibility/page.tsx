import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("accessibility");

export default async function Page() {
  const [account, inView, prefix, focusInView] = await Promise.all([
    readLearnDemo("account"),
    readError("unique_id_in_view"),
    readError("unique_id_prefix"),
    readError("focus_in_view"),
  ]);

  return (
    <ChapterLayout
      slug="accessibility"
      learn={[
        "know how people use a page without a mouse, or without seeing it, and what they rely on",
        "give each copy of a component ids of its own with unique_id(), to tie a field to its label and its error",
        "move the keyboard focus with focus(), for arrow keys between tabs and after a row is removed",
        "build tabs that a keyboard and a screen reader can use, and read their wires",
      ]}
    >
      <Part id="who" kind="concept" title="Who uses your page differently">
        <P>
          Some people never touch a mouse. They press Tab to move from one control to the next, and Enter or Space
          to press it. Some can&apos;t see the screen, and a screen reader reads it aloud: for each control, what it is
          and what it is called. Both depend on the HTML underneath, and spidder writes exactly the elements you name.
        </P>
        <Definition term="Keyboard focus">
          The one element that key presses go to. Tab moves it to the next control, Shift+Tab to the one before, and
          the browser draws a ring around it.
        </Definition>
        <Definition term="Accessible name">
          What a screen reader calls a control: a button&apos;s text, or a field&apos;s <C>label</C> or{" "}
          <C>aria_label</C>.
        </Definition>
        <P>
          You already do much of this. A <C>button()</C> can be reached with Tab and pressed with Enter, and{" "}
          <C>aria_label</C> names a control that has no text of its own (see{" "}
          <A href={chapterHref("attributes")}>Attributes and classes</A>). Two things need more than an attribute,
          and spidder 0.18.0 adds a builtin for each.
        </P>
      </Part>

      <Part id="ids" kind="concept" title="Tying two elements together">
        <P>
          HTML ties elements together by id. <C>label(for_=...)</C> names the field with that id, and{" "}
          <C>aria_describedby</C> points a field at text that explains it, such as its error, which a screen reader
          reads after the field&apos;s name. Here is a field written with fixed ids:
        </P>
        <CodeBlock
          lang="python"
          title="Works once, breaks twice"
          code={`@component
def Field(name: str, error: str = ""):
    return div(
        label(name, for_="field"),
        input(id="field", aria_describedby="field-error"),
        span(error, id="field-error"),
    )`}
        />
        <P>
          Use it once and it works. Use it twice, and the page has two elements with the id <C>field</C>. Both labels
          name the first input, the second input has no name at all, and both fields are described by the first
          one&apos;s error. Nothing on the screen looks wrong, so you would only find out from someone who uses a
          screen reader.
        </P>
        <Definition term="unique_id()">
          A builtin from spidder 0.18.0. On a line of a component&apos;s body, it gives an id that no other element on
          the page has, made once for each copy of the component.
        </Definition>
        <CodeBlock
          lang="python"
          code={`@component
def Field(name: str, error: str = ""):
    field = unique_id("field")          # "field-sp1", then "field-sp2"
    error_id = f"{field}-error"
    return div(
        label(name, for_=field),
        input(id=field, aria_describedby=error_id),
        span(error, id=error_id),
    )`}
        />
        <Table
          head={["You write", "You get"]}
          rows={[
            [<C key="a">unique_id()</C>, <>An id such as <C key="b">sp3</C></>],
            [<C key="a">unique_id(&quot;field&quot;)</C>, <><C key="b">field-sp3</C>: the word, which must be written as a string, goes in front</>],
            [<C key="a">f&quot;{"{"}field{"}"}-error&quot;</C>, "More ids, built from it"],
          ]}
        />
        <P>
          Why a line of the body? The body runs once for each copy (<A href={chapterHref("built-once")}>Built once,
          never re-rendered</A>), so each copy gets one id, and it never changes while the copy is on the page. A
          copy that is removed and shown again is a new copy, with a new id.
        </P>
      </Part>

      <Part id="focus" kind="concept" title="Moving the focus">
        <P>
          The browser moves the focus when someone presses Tab. Sometimes your app has to move it instead:
        </P>
        <List>
          <li>
            <Strong>Arrow keys in a row of tabs.</Strong> Only the selected tab is in the Tab order, with{" "}
            <C>tabindex=&quot;0&quot;</C>; the others have <C>&quot;-1&quot;</C>. One press of Tab passes the whole
            row, and the arrow keys move along it. Pressing → has to select the next tab and move the focus to it.
          </li>
          <li>
            <Strong>After something is removed.</Strong> When the Remove button that had the focus disappears, the
            focus falls back to the page itself. A screen reader says nothing and loses its place, and where the next
            Tab goes depends on the browser. Moving the focus to a useful place keeps the user where they were.
          </li>
        </List>
        <Definition term="focus(id)">
          A builtin from spidder 0.18.0, called in a handler. It moves the keyboard focus to the element with that id.
        </Definition>
        <CodeBlock
          lang="python"
          code={`on_keydown=lambda key: (
    set_selected(i + 1),
    focus(f"{tabs}-{i + 1}"),
) if key == "ArrowRight" else None`}
        />
        <P>
          The handler selects the tab and moves the focus in one go. The focus moves once the page shows what the
          handler changed, so <C>focus</C> can come before or after the setter, and it can focus an element the same
          handler makes appear. If no element has the id, nothing happens.
        </P>
        <Callout kind="note">
          <C>autofocus=True</C> is still the simplest way to focus an element when it appears.{" "}
          <C>focus()</C> is for the moments in between.
        </Callout>
      </Part>

      <Part id="build" kind="build" title="Build an account panel">
        <Step n={1} title="Write it">
          <P>
            Two tabs, Profile and Team, that work from the keyboard. Profile has two fields that say what is wrong
            with them; Team has a list you can remove people from and add them to:
          </P>
          <CodeBlock lang="python" title="account.py" code={account.python} />
          <List>
            <li>
              <Strong>
                <C>Field</C>:
              </Strong>{" "}
              <C>unique_id(&quot;field&quot;)</C> gives each of the two copies its own id. The <C>label</C> points at
              the input with <C>for_</C>, and the input points at its error with <C>aria_describedby</C>, only while
              there is one. <C>aria_invalid</C> tells a screen reader the value needs fixing.
            </li>
            <li>
              <Strong>
                <C>Account</C>:
              </Strong>{" "}
              each tab says what it is (<C>role=&quot;tab&quot;</C>), whether it is selected, and which panel it
              controls. → and ← select the next or previous tab and focus it. <C>(i - 1) % len(TABS)</C> wraps from
              the first tab to the last, because <C>%</C> is Python&apos;s: <C>-1 % 2</C> is <C>1</C>.
            </li>
            <li>
              <Strong>The panels:</Strong> both are built once, and the one not selected gets Tailwind&apos;s{" "}
              <C>hidden</C> class. A conditional would throw the other panel away (see{" "}
              <A href={chapterHref("conditionals")}>Showing and hiding</A>), and what you typed in Profile with it.
              A hidden element can&apos;t be reached with Tab, so the keyboard skips it too.
            </li>
            <li>
              <Strong>
                <C>Team</C>:
              </Strong>{" "}
              each Remove button has a name that says who it removes, and pressing it moves the focus to the
              new-member field, so the keyboard user stays where they were working.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Click Profile, then put the mouse away. Press → and ← to switch tabs. On Team, press Tab to reach a Remove
            button and Enter to press it: the focus lands in the field, ready for a new name. Type one and press
            Enter. Back on Profile, type a name, and its error goes away.
          </P>
          <LiveExample src="/live/learn/account.js" exportName="Account" title="account.py, compiled and running" />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={account.explain} />
          <P>
            <C>field</C> and <C>tabs</C> have no wires: each copy&apos;s id is made once and never written again.{" "}
            <C>error_id</C> is listed as computed because it is built from one, but nothing it reads ever changes, so
            it is worked out once. <C>focus</C> adds no wires either. It runs when a handler does, like a setter.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "unique_id_in_view", label: "unique_id() in the view", file: "unique_id_in_view.py", output: inView },
              { id: "unique_id_prefix", label: "A prop in the prefix", file: "unique_id_prefix.py", output: prefix },
              { id: "focus_in_view", label: "focus() in the view", file: "focus_in_view.py", output: focusInView },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>A fixed id in a component.</Strong> No error: it works until the component is used twice. If a
            component writes an <C>id</C>, make it with <C>unique_id()</C>.
          </li>
          <li>
            <Strong>
              <C>unique_id()</C> in the view.
            </Strong>{" "}
            The view would need the same id in two places, the input and the label, so give it a name on its own
            line first.
          </li>
          <li>
            <Strong>A prop in the prefix.</Strong> <C>unique_id(f&quot;field-{"{"}name{"}"}&quot;)</C> is an error:
            the prefix is a plain string. The id is unique without the name, and you can add the name after:{" "}
            <C>f&quot;{"{"}field{"}"}-{"{"}name{"}"}&quot;</C>.
          </li>
          <li>
            <Strong>
              <C>focus()</C> in the view.
            </Strong>{" "}
            A view says what the page shows, and focus moves when something happens, so it goes in a handler. To
            focus an element when it appears, give it <C>autofocus=True</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A Field writes `input(id=\"field\")`, and a form uses two Fields. What goes wrong?",
              options: [
                { text: "The compiler stops with an error" },
                { text: "Labels and errors point at the first field only, and nothing on screen shows it", correct: true },
                { text: "Nothing: the browser renames the second id" },
              ],
              explanation: "An id must be unique on the page. With two, every link to it finds the first. unique_id() gives each copy its own.",
            },
            {
              question: "Where does `unique_id()` go?",
              options: [
                { text: "On a line of a component's body, given a name", correct: true },
                { text: "Anywhere in the view" },
                { text: "In a helper function" },
              ],
              explanation: "The body runs once per copy, so each copy gets one id that never changes. Anywhere else is a compile error that says where it goes.",
            },
            {
              question: "A handler does `(set_open(True), focus(box))`, and the element with id `box` only shows when `open` is true. Does the focus land on it?",
              options: [
                { text: "Yes: focus waits until the page shows what the handler changed", correct: true },
                { text: "No: the element doesn't exist yet when focus runs" },
                { text: "Only if focus comes first" },
              ],
              explanation: "focus() moves the focus after the update, so the order of the two calls doesn't matter.",
            },
            {
              question: "Why does only the selected tab have `tabindex=\"0\"`?",
              options: [
                { text: "So one Tab press passes the whole row, and the arrow keys move along it", correct: true },
                { text: "To hide the other tabs from screen readers" },
                { text: "Because tabindex sets the order of the panels" },
              ],
              explanation: "That is how a tab row works on every platform: Tab enters and leaves it, arrows move inside. The other tabs are still read out.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>Keyboard users move with Tab and arrows; screen readers read each control&apos;s role and name.</>,
            <>HTML ties elements by id, and an id must be unique on the page, even when a component is used twice.</>,
            <><C>unique_id(&quot;field&quot;)</C>, on a line of the body, gives each copy its own id, made once.</>,
            <><C>focus(id)</C> in a handler moves the focus once the page has updated: for arrow keys, and after a removal.</>,
            <>Hide a tab&apos;s panel with a class, not a conditional, to keep what is in it.</>,
            <>Neither adds wires. An app that uses neither ships the same bytes as before.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
