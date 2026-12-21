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

export const metadata = chapterMetadata("helpers");

export default async function Page() {
  const [gradebook, helperChange, recordAssign] = await Promise.all([
    readLearnDemo("gradebook"),
    readError("helper_change"),
    readError("record_assign"),
  ]);

  return (
    <ChapterLayout
      slug="helpers"
      learn={[
        "write helpers with if, elif, for, while, try and several returns",
        "build up a list, dict or set inside a helper, and why one it was given can't change",
        "catch and raise errors the way Python does",
        "keep a record's fields together in a @dataclass, and update it with replace",
      ]}
    >
      <Part id="plain" kind="concept" title="A helper is plain Python">
        <P>
          In <A href={chapterHref("python")}>Everyday Python</A>, helpers worked out a value and returned it. Real logic
          needs more: a choice between several cases, a loop that adds things up, a step that might fail. A helper can
          hold all of it, because it is ordinary Python that runs each time it is called:
        </P>
        <CodeBlock
          lang="python"
          code={`def grade(score):
    if score >= 90:
        return "A"
    elif score >= 75:
        return "B"
    elif score >= 50:
        return "C"
    return "F"


def grades_given(students):
    counts = {}
    for student in students:
        if not student.scores:
            continue
        letter = grade(sum(student.scores) / len(student.scores))
        counts[letter] = counts.get(letter, 0) + 1
    return counts`}
        />
        <Table
          head={["You can write", "Notes"]}
          rows={[
            [<><C key="a">if</C> / <C key="b">elif</C> / <C key="c">else</C></>, "with Python's truthiness: an empty list is false"],
            [<><C key="a">for</C>, <C key="b">while</C>, <C key="c">break</C>, <C key="d">continue</C></>, <>over lists, strings, dicts, <C key="e">range</C>, and <C key="f">for i, x in enumerate(xs)</C></>],
            [<>several <C key="a">return</C>s</>, <>falling off the end returns <C key="b">None</C>, as in Python</>],
            [<><C key="a">total += x</C>, <C key="b">a, b = b, a + b</C></>, "and the other op= forms"],
            [<><C key="a">try</C> / <C key="b">except</C> / <C key="c">else</C> / <C key="d">finally</C>, <C key="e">raise</C>, <C key="f">assert</C></>, "covered below"],
            [<><C key="a">match</C>, generators with <C key="b">yield</C>, <C key="c">*args</C> and <C key="d">**kwargs</C>, functions inside functions</>, <>from spidder 0.19.0; see <A key="e" href="/docs/helpers">Helpers and constants</A></>],
          ]}
        />
        <P>
          The compiled helper is a plain JavaScript function, close to what you would write by hand. What it depends on
          is still exactly its arguments, so <C>p(grades_given(students))</C> updates when <C>students</C> changes.
        </P>
      </Part>

      <Part id="made-here" kind="concept" title="Changing only what it made">
        <P>
          <C>counts = {"{}"}</C> above is a dict the helper made, so it can fill it in. A list it was{" "}
          <Strong>given</Strong> is different: in Python, changing it changes the caller&apos;s list too, and in spidder
          the caller&apos;s list may be a live value, which only its setter may change. So that is a compile error:
        </P>
        <CodeBlock
          lang="python"
          code={`def with_total(numbers):
    numbers.append(sum(numbers))      # an error: numbers came from the caller
    return numbers


def with_total(numbers):
    mine = list(numbers)              # a copy, made here
    mine.append(sum(mine))
    return mine`}
        />
        <Definition term="Made here">
          A list, dict or set that every assignment in the helper builds anew: <C>[]</C>, <C>{"{}"}</C>,{" "}
          <C>set()</C>, a comprehension, <C>list(...)</C>, <C>{"{**d}"}</C>. The helper may change it in place with{" "}
          <C>append</C>, <C>update</C>, <C>add</C>, <C>xs[i] = v</C>, <C>counts[k] += 1</C> and the rest.
        </Definition>
      </Part>

      <Part id="errors" kind="concept" title="Errors, as Python has them">
        <P>Turning typed text into a number can fail. Catch it, as you would in Python:</P>
        <CodeBlock
          lang="python"
          code={`def parse_score(text):
    try:
        score = int(text)
    except ValueError:
        return None
    if score < 0 or score > 100:
        return None
    return score`}
        />
        <List>
          <li>
            <C>except</C> matches by name and by family, as Python does: <C>except LookupError</C> catches a{" "}
            <C>KeyError</C>. In <C>except ValueError as e</C>, <C>e</C> holds the message.
          </li>
          <li>
            <C>raise ValueError(&quot;...&quot;)</C> raises one of your own. An error nothing catches stops what was
            running; <C>spidder dev</C> shows it on the page, and the browser&apos;s developer tools show its Python line.
          </li>
          <li>
            Reading a name before it is set raises <C>UnboundLocalError</C>, at the line, as in Python.
          </li>
        </List>
      </Part>

      <Part id="records" kind="concept" title="Records: @dataclass">
        <P>
          A student has a name and some scores. A dict works, but a <C>@dataclass</C> names the fields once, checks every
          place that makes one, and prints itself readably:
        </P>
        <CodeBlock
          lang="python"
          code={`from dataclasses import dataclass, replace


@dataclass
class Student:
    name: str
    scores: list


ada = Student("Ada", [92, 88])     # Student(1) would be a compile error: scores is missing
ada.name                           # 'Ada'
replace(ada, scores=ada.scores + [75])`}
        />
        <P>
          A record is never changed in place: <C>replace</C> makes a new one with some fields changed, which is exactly
          what a setter needs. <C>asdict(student)</C> turns one into a dict to send, and <C>Student(**row)</C> makes one
          from a dict a server sent. Tuples and sets work too, as in Python: <C>return low, high</C> and{" "}
          <C>{"{t for t in tags}"}</C>.
        </P>
        <Callout kind="note" title="Records print as Python's">
          <C>str(ada)</C> is <C>Student(name=&apos;Ada&apos;, scores=[92, 88])</C>, two records are equal when their
          fields are, and a record can&apos;t go in a set. From spidder 0.19.0 a record can have methods too, and a
          plain class can have <C>__init__</C>, properties and a base class: see{" "}
          <A href="/docs/expressions">Supported Python</A>.
        </Callout>
      </Part>

      <Part id="build" kind="build" title="Build a gradebook">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="gradebook.py" code={gradebook.python} />
          <List>
            <li>
              <C>Student</C> is a record; the list of students is state, made of records.
            </li>
            <li>
              <C>grade</C> chooses with <C>if</C> and <C>elif</C>; <C>summary</C> returns early when there are no scores.
            </li>
            <li>
              <C>grades_given</C> loops, skips students with <C>continue</C>, and counts into a dict it made.
            </li>
            <li>
              <C>parse_score</C> catches the <C>ValueError</C> from <C>int</C>, so typing letters disables the buttons
              rather than breaking the page.
            </li>
            <li>
              <C>add_score</C> uses <C>replace</C> to make a new student with one more score, and a new list for the
              setter.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>Type a score, then add it to a student. Try letters, or 150: the buttons stay off.</P>
          <LiveExample src="/live/learn/gradebook.js" exportName="Gradebook" title="gradebook.py, compiled and running" />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={gradebook.explain} />
          <P>
            The helpers have no wires of their own: what they show follows from their arguments, <C>students</C> and{" "}
            <C>typed</C>, which the compiler wires.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "helper_change", label: "Changing what a helper was given", file: "helper_change.py", output: helperChange },
              { id: "record_assign", label: "Changing a record's field", file: "record_assign.py", output: recordAssign },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Changing a list a helper was given.</Strong> Copy it first, <C>mine = list(numbers)</C>, then change
            the copy.
          </li>
          <li>
            <Strong>Setting a field.</Strong> <C>task.done = True</C> would change a value something else may be showing.
            Make a new record: <C>replace(task, done=True)</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A helper starts with `rows = []`. Can it call `rows.append(x)`?",
              options: [
                { text: "Yes: the helper made rows, so it may change it", correct: true },
                { text: "No: helpers can't change anything" },
                { text: "Only inside a try block" },
              ],
              explanation: "A list, dict or set the helper made itself can change in place. One it was given can't.",
            },
            {
              question: "What does a helper return if it ends without a return statement?",
              options: [
                { text: "undefined" },
                { text: "None, as in Python", correct: true },
                { text: "It is a compile error" },
              ],
              explanation: "Falling off the end of a function returns None in Python, and in spidder.",
            },
            {
              question: "How do you mark a task done, given `task` is a @dataclass in state?",
              options: [
                { text: "task.done = True" },
                { text: "set_task(replace(task, done=True))", correct: true },
                { text: "task.update(done=True)" },
              ],
              explanation: "A record is never changed in place. replace makes a new one, and the setter shows it.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A helper is plain Python: <C>if</C>, loops, <C>try</C>, several returns, <C>+=</C> and unpacking.</>,
            <>It may change a list, dict or set it made itself, never one it was given.</>,
            <>Errors are Python&apos;s, caught and raised by name.</>,
            <>A <C>@dataclass</C> keeps a record&apos;s fields together; <C>replace</C> makes a changed copy.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
