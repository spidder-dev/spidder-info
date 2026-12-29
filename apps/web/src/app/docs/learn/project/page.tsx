import type { ReactNode } from "react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { readLearnDemo } from "@/lib/demos";
import { lineOf } from "@/lib/highlight";
import { chapterHref, chapterIndex, type ChapterSlug } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("project");

/** One component's source from a demo file: from its decorator to the next component. */
function componentSource(code: string, name: string): string {
  const start = code.indexOf(`@component\ndef ${name}(`);
  if (start === -1) throw new Error(`componentSource: ${name} not found`);
  const next = code.indexOf("\n\n\n@component", start + 1);
  return code.slice(start, next === -1 ? undefined : next).trimEnd();
}

function Ch({ slug, children }: { slug: ChapterSlug; children: ReactNode }) {
  return <A href={chapterHref(slug)}>{children}</A>;
}

/** A worked answer, closed until the learner asks for it. */
function Solution({ children }: { children: ReactNode }) {
  return (
    <details className="group my-4 rounded-xl border border-white/[0.08] bg-ink-900/60">
      <summary className="cursor-pointer list-none px-4 py-3 text-[13.5px] text-silk-2 hover:text-silk">
        <span className="group-open:hidden">Show one way to do it</span>
        <span className="hidden group-open:inline">One way to do it</span>
      </summary>
      <div className="px-4 pb-1">{children}</div>
    </details>
  );
}

export default async function Page() {
  const habits = await readLearnDemo("habits");
  const panel = componentSource(habits.python, "Panel");
  const streak = componentSource(habits.python, "Streak");
  const row = componentSource(habits.python, "HabitRow");
  const app = componentSource(habits.python, "Habits");

  return (
    <ChapterLayout
      slug="project"
      learn={[
        "plan an app: which components it needs, and which state, and where that state lives",
        "build it one component at a time, using every concept from the course",
        "read its full wire report and map each wire to the chapter that taught it",
        "extend it on your own with four small exercises",
      ]}
    >
      <Part id="plan" kind="concept" title="Plan before you build">
        <P>
          You will build a habit tracker: a few daily habits, each with a streak. Mark one done and its streak goes up.
          Start a new day and everything is open again. You can hide finished habits to see what&apos;s left.
        </P>
        <P>
          Before writing code, answer two questions. They are the same two questions for any app.
        </P>
        <H3>1. What can change? That is your state.</H3>
        <Table
          head={["State", "Starts as", "Why it is state"]}
          rows={[
            [<C key="a">habits</C>, "a list of three dicts: id, name, streak, done", "Marking done and starting a new day change it."],
            [<C key="b">show_all</C>, <C key="c">True</C>, "The filter button flips it."],
          ]}
        />
        <P>
          Everything else is <Strong>computed</Strong> from these two: the &quot;2 of 3 done&quot; summary, which rows
          show, the &quot;everything is done&quot; message. Computed values don&apos;t need state of their own; they are
          live because what they read is live (<Ch slug="live-values">chapter {chapterIndex("live-values") + 1}</Ch>).
        </P>
        <H3>2. What repeats, or wraps? Those are your components.</H3>
        <Table
          head={["Component", "Job", "Takes"]}
          rows={[
            [<C key="a">Panel</C>, "A titled box that wraps content", <><C key="b">title</C>, <C key="c">subtitle</C>, <C key="d">children</C></>],
            [<C key="a">Streak</C>, "The streak pill, green when done today", <><C key="b">days</C>, <C key="c">done</C></>],
            [<C key="a">HabitRow</C>, "One habit: name, streak, a Done button", <><C key="b">habit</C>, <C key="c">on_check</C> (a callback)</>],
            [<C key="a">Habits</C>, "Owns the state and puts it all together", "nothing"],
          ]}
        />
        <P>
          The state lives in <C>Habits</C>, the top. Data flows down as props; the Done click flows up through{" "}
          <C>on_check</C> (<Ch slug="children-callbacks">chapter {chapterIndex("children-callbacks") + 1}</Ch>).
        </P>
      </Part>

      <Part id="build" kind="build" title="Build it, one component at a time">
        <P>
          Create <C>habits.py</C> and run <C>spidder dev habits.py</C>. It mounts the last component in the file,{" "}
          <C>Habits</C>. Add each component below in order; the page reloads on every save.
        </P>
        <P>
          Until <C>Habits</C> is there, in step 4, the last component is a piece that nothing gives its values, so the page
          shows an error, and from 0.24.8 <C>spidder dev</C> warns that the page starts with that piece. Both go away with
          step 4.
        </P>

        <Step n={1} title="Panel: a box with children">
          <CodeBlock lang="python" title="habits.py (Panel)" code={panel} />
          <P>
            Two value props and a <C>children</C> slot (<Ch slug="children-callbacks">chapter {chapterIndex("children-callbacks") + 1}</Ch>). The caller will
            put the whole app inside it.
          </P>
        </Step>

        <Step n={2} title="Streak: a class that follows a prop">
          <CodeBlock lang="python" title="habits.py (Streak)" code={streak} />
          <P>
            The text reads <C>days</C> and the class reads <C>done</C>, so each gets its own wire. The class chooses
            between two <Strong>whole</Strong> class names, so Tailwind can find them (<Ch slug="attributes">chapter {chapterIndex("attributes") + 1}</Ch>).
          </P>
        </Step>

        <Step n={3} title="HabitRow: attributes and a callback">
          <CodeBlock lang="python" title="habits.py (HabitRow)" code={row} mark={[lineOf(row, "disabled=")]} />
          <List>
            <li>The name is struck through when done: a class wire.</li>
            <li>
              <C>disabled=habit[&quot;done&quot;]</C> turns the button off once the habit is done. <C>True</C> sets the
              attribute; <C>False</C> leaves it off (<Ch slug="attributes">chapter {chapterIndex("attributes") + 1}</Ch>).
            </li>
            <li>
              The button doesn&apos;t change anything itself. It calls <C>on_check(habit[&quot;id&quot;])</C> to tell the
              parent which habit was done.
            </li>
          </List>
        </Step>

        <Step n={4} title="Habits: the state and the updates">
          <CodeBlock
            lang="python"
            title="habits.py (Habits)"
            code={app}
            mark={[lineOf(app, 'x["streak"] + 1'), lineOf(app, 'if show_all or not h["done"]')]}
          />
          <P>Four expressions do all the work. Each is plain Python you already know:</P>
          <Table
            head={["Expression", "What it does", "Chapter"]}
            rows={[
              [
                <C key="a">{"{**x, \"done\": True, \"streak\": x[\"streak\"] + 1}"}</C>,
                "Marking done: a new dict with done set and the streak one higher. The list is rebuilt with that one dict replaced, never changed in place.",
                <Ch key="b" slug="events">5</Ch>,
              ],
              [
                <C key="a">{"[{**h, \"done\": False} for h in habits]"}</C>,
                "New day: every habit open again. Streaks are kept.",
                <Ch key="b" slug="events">5</Ch>,
              ],
              [
                <C key="a">{"for h in habits if show_all or not h[\"done\"]"}</C>,
                "The filter: all habits, or only the open ones. A changed filter changes which rows the list has.",
                <Ch key="b" slug="lists">7</Ch>,
              ],
              [
                <C key="a">{"f\"{len([h for h in habits if h['done']])} of {len(habits)} habits done\""}</C>,
                "The summary: counts done habits with a comprehension. It reads habits, so it is live.",
                <Ch key="b" slug="live-values">3</Ch>,
              ],
            ]}
          />
          <P>
            The last child is a conditional: the &quot;everything is done&quot; message shows only when no habit is still
            open, and is not built otherwise (<Ch slug="conditionals">chapter {chapterIndex("conditionals") + 1}</Ch>).
          </P>
        </Step>

        <Step n={5} title="Run it">
          <LiveExample src="/live/learn/habits.js" exportName="Habits" title="habits.py, compiled and running" />
          <P>
            Mark habits done, hide the finished ones, start a new day. Watch the write counter: each click writes only the
            parts of the page that show what changed.
          </P>
        </Step>
      </Part>

      <Part id="wires" kind="concept" title="Read the whole app's wires">
        <WireMap explain={habits.explain} />
        <P>Every line in that report is something you have learned. Here is each wire, mapped to its chapter:</P>
        <Table
          head={["Wire", "What it is", "Chapter"]}
          rows={[
            [<><C key="a">title</C>, <C key="b">subtitle</C> → text</>, "Props, written into the panel", <Ch key="c" slug="props">{chapterIndex("props") + 1}</Ch>],
            [<><C key="a">habits</C> → prop <C key="b">subtitle</C></>, "A computed value passed as a prop: the summary", <Ch key="c" slug="live-values">{chapterIndex("live-values") + 1}</Ch>],
            [<><C key="a">days</C> → text, <C key="b">done</C> → class</>, "A text wire and an attribute wire", <Ch key="c" slug="attributes">{chapterIndex("attributes") + 1}</Ch>],
            [<><C key="a">show_all</C> → text in &lt;button&gt;</>, "A conditional expression as text: \"Show remaining\" or \"Show all\"", <Ch key="c" slug="wires">{chapterIndex("wires") + 1}</Ch>],
            [<><C key="a">habit</C> → class and text of the name</>, "One prop feeding two targets", <Ch key="c" slug="wires">{chapterIndex("wires") + 1}</Ch>],
            [<><C key="a">habit</C> → <C key="b">disabled</C></>, "A boolean attribute following state", <Ch key="c" slug="attributes">{chapterIndex("attributes") + 1}</Ch>],
            [<><C key="a">habit</C> → props of <C key="b">Streak</C></>, "A wire continuing into a child component", <Ch key="c" slug="props">{chapterIndex("props") + 1}</Ch>],
            [<><C key="a">habits</C>, <C key="b">show_all</C> → which rows</>, "The list's rows: changed by updates and by the filter", <Ch key="c" slug="lists">{chapterIndex("lists") + 1}</Ch>],
            [<><C key="a">h</C> → prop <C key="b">habit</C> (in each row)</>, "A row item, passed into a row component", <Ch key="c" slug="lists">{chapterIndex("lists") + 1}</Ch>],
            [<><C key="a">habits</C> → whether &lt;p&gt; or nothing shows</>, "A branch", <Ch key="c" slug="conditionals">{chapterIndex("conditionals") + 1}</Ch>],
            [<>(inside Panel&apos;s children)</>, "Elements written by Habits, placed by Panel", <Ch key="c" slug="children-callbacks">{chapterIndex("children-callbacks") + 1}</Ch>],
          ]}
        />
        <P>
          Notice what is <Strong>not</Strong> in the report: <C>on_check</C> and the button handlers. They write nothing
          themselves; they call setters, and the setters&apos; values have wires. And the last two lines of the report say
          it plainly: 11 elements and 3 text nodes are built once and never written again.
        </P>
      </Part>

      <Part id="extend" kind="build" title="Extend it">
        <P>
          Four exercises, each possible with what spidder supports today. Try each one before opening the answer. Run{" "}
          <C>spidder explain habits.py</C> afterwards and find your new wires.
        </P>

        <H3>1. Add a fourth habit</H3>
        <P>Add &quot;Drink water&quot; with a streak of 2.</P>
        <Callout kind="tip" title="Hint">The starting habits are the initial value of one piece of state. Ids must stay unique, because they are the keys.</Callout>
        <Solution>
          <CodeBlock
            lang="python"
            code={`habits, set_habits = state([
    {"id": 1, "name": "Read 10 pages", "streak": 4, "done": False},
    {"id": 2, "name": "Walk outside", "streak": 12, "done": True},
    {"id": 3, "name": "Practise Python", "streak": 0, "done": False},
    {"id": 4, "name": "Drink water", "streak": 2, "done": False},
])`}
          />
        </Solution>

        <H3>2. Show how many are left</H3>
        <P>Next to the two buttons, show &quot;2 left&quot;, counting habits not yet done.</P>
        <Callout kind="tip" title="Hint">The summary already counts done habits. Count the other way, inside an f-string.</Callout>
        <Solution>
          <CodeBlock
            lang="python"
            code={`span(f"{len([h for h in habits if not h['done']])} left", className="ml-auto text-zinc-400"),`}
          />
          <P>Put it in the row of buttons. It reads <C>habits</C>, so explain shows one new text wire.</P>
        </Solution>

        <H3>3. Undo a habit</H3>
        <P>When a habit is done, show an &quot;Undo&quot; button beside it that reopens it and takes one off the streak.</P>
        <Callout kind="tip" title="Hint">
          You need a second callback on <C>HabitRow</C>, a conditional for the button, and an update in <C>Habits</C>.
          Use <C>max(x[&quot;streak&quot;] - 1, 0)</C> so a streak never goes below zero.
        </Callout>
        <Solution>
          <CodeBlock
            lang="python"
            code={`# In HabitRow's signature
def HabitRow(habit: dict, on_check: Callable[[int], None], on_undo: Callable[[int], None]):

# In HabitRow, after the Done button
button("Undo", className="text-xs text-zinc-400 underline", on_click=lambda: on_undo(habit["id"]))
if habit["done"]
else None,

# In Habits, where HabitRow is called
on_undo=lambda id: set_habits(
    [{**x, "done": False, "streak": max(x["streak"] - 1, 0)} if x["id"] == id else x for x in habits]
),`}
          />
        </Solution>

        <H3>4. Say something when the filter hides everything</H3>
        <P>With &quot;Show remaining&quot; on and every habit done, the list is empty. Show &quot;Nothing to show.&quot; instead.</P>
        <Callout kind="tip" title="Hint">A conditional with <C>else None</C>, testing whether the filtered list is empty.</Callout>
        <Solution>
          <CodeBlock
            lang="python"
            code={`p("Nothing to show.", className="text-sm text-zinc-500")
if not [h for h in habits if show_all or not h["done"]]
else None,`}
          />
          <P>An empty list is false, as in Python, so <C>not [...]</C> is true when nothing matches.</P>
        </Solution>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "Why is the \"2 of 3 habits done\" summary not its own piece of state?",
              options: [
                { text: "Because f-strings can't be stored in state" },
                { text: "Because it is computed from `habits`, so it is already live", correct: true },
                { text: "Because Panel can't take state as a prop" },
              ],
              explanation: "Anything computed from a live value is live. Storing it separately would mean keeping two values in step by hand.",
            },
            {
              question: "You click Done on a habit. Which component's body runs again?",
              options: [
                { text: "HabitRow's" },
                { text: "Habits', because it owns the state" },
                { text: "None: only the wires of `habits` are written", correct: true },
              ],
              explanation: "The callback calls `set_habits`. The list keeps the row (same key), gives it the new dict, and the row's wires write what changed.",
            },
            {
              question: "Turning on \"Show remaining\" hides finished habits. What happens to their rows?",
              options: [
                { text: "They are hidden with CSS" },
                { text: "They are removed from the list and disposed", correct: true },
                { text: "Their streaks reset" },
              ],
              explanation: "`show_all` is read by the comprehension's filter, so it is a wire to \"which rows the list has\". Rows whose items no longer pass are removed.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>Plan with two questions: what can change (state), and what repeats or wraps (components).</>,
            <>Keep state at the top, compute everything else from it, pass data down as props and events up as callbacks.</>,
            <>Every wire in the report is a concept from this course: text, class, attribute, branch, rows, and props.</>,
            <>You built a small app using only Python expressions. Nothing in it ever re-runs.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
