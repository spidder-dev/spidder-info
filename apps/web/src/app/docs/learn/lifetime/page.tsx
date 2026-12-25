import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("lifetime");

export default async function Page() {
  const [timer, notice, everyNoSeconds] = await Promise.all([
    readLearnDemo("timer"),
    readLearnDemo("notice"),
    readError("every_no_seconds"),
  ]);

  return (
    <ChapterLayout
      slug="lifetime"
      learn={[
        "learn what a component's lifetime is, and when it starts and ends",
        "run code when a component appears and when it leaves, with on_mount and on_cleanup",
        "start timers with every and after that stop by themselves",
        "see why none of this needs a dependency list, or a cleanup function you must remember",
      ]}
    >
      <Part id="lifetime" kind="concept" title="Things that happen over time">
        <P>
          Everything so far has happened because someone did something: a click, a keystroke, a pick. Some things
          happen on their own. A clock ticks. A &quot;Saved&quot; message disappears after two seconds. A chat
          connects when it opens and disconnects when it closes.
        </P>
        <P>
          All of those are tied to a component being on the page. The clock should tick while it is shown, and stop when
          it isn&apos;t. That span of time has a name:
        </P>
        <Definition term="Lifetime">
          From when a component appears on the page to when it leaves. It appears when it is first built and put in the
          page. It leaves when a conditional hides it, a list removes its row, or the whole app is unmounted.
        </Definition>
        <P>
          You met the machinery behind this in <A href={chapterHref("conditionals")}>chapter {chapterIndex("conditionals") + 1}</A>:
          when a branch is hidden, everything it built is <Strong>disposed</Strong>, and its wires stop. Lifetime
          functions plug into exactly that. Whatever a component starts belongs to it, and is stopped with it.
        </P>
      </Part>

      <Part id="functions" kind="concept" title="Four lifetime functions">
        <P>Each is a statement in the component&apos;s body, next to its <C>state</C> calls:</P>
        <Table
          head={["You write", "It runs"]}
          rows={[
            [<C key="a">on_mount(lambda: ...)</C>, "once, after the component is on the page"],
            [<C key="a">on_cleanup(lambda: ...)</C>, "once, when it leaves the page"],
            [<C key="a">every(seconds, lambda: ...)</C>, "repeatedly, every so many seconds, while it is on the page"],
            [<C key="a">after(seconds, lambda: ...)</C>, "once, that many seconds after it appears, unless it left first"],
          ]}
        />
        <P>
          The lambdas take no parameters, and their bodies are like a handler&apos;s: a call, several calls in a tuple, or
          a call inside a conditional (<A href={chapterHref("forms")}>chapter {chapterIndex("forms") + 1}</A>). They
          usually set state, or call a callback the parent passed in. A function that needs no value can go in by its
          name instead: <C>every(1, tick)</C>.
        </P>
        <H3>The component body still runs once</H3>
        <P>
          These don&apos;t change the rule from <A href={chapterHref("built-once")}>chapter {chapterIndex("built-once") + 1}</A>.
          The body runs once, and each of these lines registers its lambda once. Nothing re-runs to &quot;check&quot;
          whether the lambda should run again: the timer, or the leaving, triggers it.
        </P>
        <Timeline
          steps={[
            { label: "The component is built", body: <>Its body runs once. <C>every(1, ...)</C> registers a timer, but doesn&apos;t start it yet.</> },
            { label: "It is put on the page", body: <>Now <C>on_mount</C> runs, and the timers start. The page already contains the component.</> },
            { label: "Time passes", body: <>Each tick calls the lambda. It sets state, and that state&apos;s wires write, as for a click.</> },
            { label: "It leaves", body: <>Its timers stop, <C>on_cleanup</C> runs, and its wires are disposed. Nothing of it keeps running.</> },
          ]}
        />
      </Part>

      <Part id="stopwatch" kind="build" title="Build a stopwatch that stops itself">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="timer.py" code={timer.python} />
          <List>
            <li>
              <C>every(1, lambda: set_seconds(seconds + 1))</C> adds one each second. The lambda reads <C>seconds</C> when
              it runs, so it always adds to the current value.
            </li>
            <li>
              <C>on_mount</C> and <C>on_cleanup</C> report to the parent through a callback, so you can watch them run.
            </li>
            <li>
              <C>Timer</C> shows the stopwatch conditionally. Hiding it is the stopwatch&apos;s whole cleanup: there is no
              code anywhere that stops the timer.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Watch it count, hide it, wait a few seconds, then show it again. It starts from 0, because showing it builds a
            new stopwatch, with its own state and its own timer. The log shows each one appear and leave.
          </P>
          <LiveExample src="/live/learn/timer.js" exportName="Timer" title="timer.py, compiled and running" />
          <P>
            The write counter in the header climbs by one each second while the stopwatch is shown, and stops while it is
            hidden. That is the timer, stopped.
          </P>
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={timer.explain} />
          <P>
            The timer isn&apos;t a wire: it doesn&apos;t write to the page. It sets <C>seconds</C>, and <C>seconds</C>{" "}
            has one wire, the text of the <C>&lt;p&gt;</C>. Each tick writes exactly that one text node.
          </P>
        </Step>
      </Part>

      <Part id="after" kind="build" title="A message that closes itself">
        <P>
          <C>after</C> runs once. The classic use is a notice that disappears on its own, and can also be dismissed
          early:
        </P>
        <CodeBlock lang="python" title="notice.py" code={notice.python} />
        <P>
          Click Save, then either wait two seconds or click Dismiss. The counts show which happened. Dismissing early
          hides the notice, so it leaves, and its <C>after</C> timer is cancelled with it: the timer count never goes up
          for a notice you dismissed.
        </P>
        <LiveExample src="/live/learn/notice.js" exportName="SaveButton" title="notice.py, compiled and running" />
        <Callout kind="tip" title="The library has one ready-made">
          <C>Toast</C> in <C>spidder.ui</C> is this pattern, styled: a message that closes itself with <C>after</C>. The{" "}
          <A href={chapterHref("library")}>library chapter</A> uses it.
        </Callout>
      </Part>

      <Part id="no-leaks" kind="concept" title="Why there is nothing to forget">
        <P>In most frameworks, a timer is something you start, and must remember to stop. In React:</P>
        <CodeBlock
          lang="tsx"
          title="React"
          code={`useEffect(() => {
  const id = setInterval(() => setSeconds((s) => s + 1), 1000);
  return () => clearInterval(id);   // forget this line, and the timer outlives the component
}, []);                             // and this list must name what the effect reads`}
        />
        <P>
          Two things can go wrong there, and neither shows until the app runs. Forget the cleanup, and a component that
          left long ago keeps ticking, writing to state nobody shows. Get the dependency list wrong, and the effect runs
          with old values, or too often.
        </P>
        <P>spidder removes both:</P>
        <List>
          <li>
            <Strong>No cleanup to write.</Strong> <C>every</C> and <C>after</C> belong to their component, through the
            same ownership that disposes its wires. When it leaves, they stop.
          </li>
          <li>
            <Strong>No dependency list.</Strong> The body runs once, and the lambda reads live values when it runs, so it
            always sees the current ones. There is nothing to list.
          </li>
        </List>
        <P>
          <C>on_cleanup</C> is still there for things spidder can&apos;t see, like a connection you opened yourself in an
          <C>on_mount</C>. For timers and fetches, you never need it.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[{ id: "every_no_seconds", label: "A timer with no seconds", file: "every_no_seconds.py", output: everyNoSeconds }]}
          />
        </div>
        <List>
          <li>
            <Strong>Leaving out the seconds.</Strong> <C>every</C> and <C>after</C> take the number of seconds first, then
            what to run.
          </li>
          <li>
            <Strong>Calling instead of passing.</Strong> <C>on_mount(set_ready(True))</C> is rejected: it would call the
            setter while the body runs. Wrap it in a lambda, <C>on_mount(lambda: set_ready(True))</C>, as the message
            says. For a function of your own, leave the brackets out: <C>every(1, tick)</C>, not{" "}
            <C>every(1, tick())</C>.
          </li>
          <li>
            <Strong>Expecting exact timing.</Strong> <C>every(1, ...)</C> uses the browser&apos;s timers, and a background
            tab may run them less often. For a clock that must be exact, count from a start time.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "You hide a component that has `every(1, ...)`. What stops the timer?",
              options: [
                { text: "An `on_cleanup` you write that clears it" },
                { text: "Nothing: it keeps running until the page closes" },
                { text: "spidder: the timer belongs to the component, and stops when it leaves", correct: true },
              ],
              explanation: "Timers are owned by their component, like its wires. Hiding it disposes everything it started.",
            },
            {
              question: "You click Dismiss one second after the notice appeared. What happens to its `after(2, ...)`?",
              options: [
                { text: "It still fires a second later" },
                { text: "It never fires: the notice left, and its timer was cancelled with it", correct: true },
                { text: "It fires straight away" },
              ],
              explanation: "after runs once, unless the component left first. The demo's counts show it.",
            },
            {
              question: "When does `on_mount` run?",
              options: [
                { text: "Before the component's body" },
                { text: "Once, after the component is on the page", correct: true },
                { text: "Every time a value it reads changes" },
              ],
              explanation: "The body runs once to build, the component is inserted, then on_mount runs. It never runs again.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A component&apos;s <Strong>lifetime</Strong> runs from appearing on the page to leaving it.</>,
            <>
              <C>on_mount</C> and <C>on_cleanup</C> run once each, at the start and the end. <C>every</C> and{" "}
              <C>after</C> are timers.
            </>,
            <>Everything a component starts belongs to it, and stops when it leaves. There is no cleanup to forget.</>,
            <>The body still runs once. Lambdas read live values when they run, so there is no dependency list.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
