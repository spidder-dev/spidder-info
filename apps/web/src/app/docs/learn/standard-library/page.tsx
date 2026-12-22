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

export const metadata = chapterMetadata("standard-library");

export default async function Page() {
  const [journal, shuffleState, defaultdictLambda, notCompiled] = await Promise.all([
    readLearnDemo("journal"),
    readError("stdlib_shuffle_state"),
    readError("stdlib_defaultdict_lambda"),
    readError("stdlib_not_compiled"),
  ]);

  return (
    <ChapterLayout
      slug="standard-library"
      learn={[
        "import Python's own modules in components and helpers, and what an import adds to your app",
        "work with dates: today, days between two dates, a week later, and writing them out with f-strings",
        "count and group with Counter, groupby and statistics",
        "find words with re, and write and read JSON, catching bad input as Python does",
        "know what isn't compiled yet, and read the error that says so",
      ]}
    >
      <Part id="modules" kind="concept" title="Python's modules, compiled">
        <P>
          The helpers in <A href={chapterHref("helpers")}>the last chapter</A> used only Python&apos;s builtins. Real
          apps reach for more: a date a week from now, the most common words in some text, an average, a pattern. In
          Python you would import a module for each, and in spidder you do the same:
        </P>
        <CodeBlock
          lang="python"
          code={`import math
import random as rnd
from datetime import date, timedelta
from collections import Counter


def next_week():
    return date.today() + timedelta(days=7)`}
        />
        <P>
          All three kinds of import work, in components, helpers and constants. These modules compile:
        </P>
        <Table
          head={["Module", "For"]}
          rows={[
            [<C key="a">datetime</C>, "dates, times and the time between them"],
            [<><C key="a">collections</C> (<C key="b">Counter</C>, <C key="c">defaultdict</C>)</>, "counting things, and grouping them into lists"],
            [<><C key="a">itertools</C>, <C key="b">functools.reduce</C></>, "grouping, pairing, combining and running totals"],
            [<><C key="a">statistics</C>, <C key="b">math</C></>, "averages and spread; roots, logarithms, rounding"],
            [<><C key="a">re</C>, <C key="b">string</C></>, "patterns in text; the sets of letters, digits and punctuation"],
            [<C key="a">json</C>, "turning data into text and back"],
            [<C key="a">random</C>, "dice, shuffles and picks"],
            [<><C key="a">zoneinfo</C>, <C key="b">time</C></>, "a date and time in a named time zone; timing things (from 0.19.0)"],
            [<C key="a">uuid</C>, "ids that no one else will pick (from 0.19.0)"],
            [<><C key="a">collections.deque</C>, <C key="b">namedtuple</C>, <C key="c">typing.NamedTuple</C></>, "a queue with two ends; small tuples with named fields (from 0.19.0)"],
            [<><C key="a">statistics.NormalDist</C>, <C key="b">functools.partial</C></>, "a bell curve; a function with some arguments filled in (from 0.19.0)"],
          ]}
        />
        <Definition term="CPython's answers">
          Each function gives what the same call gives in CPython, the Python you run in a terminal, and raises the same
          error with the same message. spidder&apos;s tests run 1068 calls in both and compare them, one by one.
        </Definition>
        <P>
          An import costs nothing until you call something. An app that calls <C>randint</C> ships <C>randint</C> and
          the generator under it, not the rest of <C>random</C>; an app that imports nothing ships none of it. Every
          function, with its limits, is listed in the reference: <A href="/docs/stdlib">Standard library</A>.
        </P>
      </Part>

      <Part id="dates" kind="concept" title="Dates">
        <P>
          A <C>date</C> is a value like a number: you can keep it in state, add to it, compare it and sort it. A{" "}
          <C>timedelta</C> is a length of time.
        </P>
        <CodeBlock
          lang="python"
          code={`from datetime import date, timedelta

started = date(2026, 12, 7)
today = date(2026, 12, 18)

today - started                 # a timedelta of 11 days
(today - started).days          # 11
today + timedelta(days=7)       # Friday 25 December 2026
today.weekday()                 # 4: Monday is 0
today < date(2027, 1, 1)        # True
f"{today:%A %d %B}"             # 'Friday 18 December'`}
        />
        <List>
          <li>
            <Strong>Writing a date out</Strong> uses the same codes as Python&apos;s <C>strftime</C>, inside an
            f-string: <C>%A</C> is the day&apos;s name, <C>%d</C> the day of the month, <C>%b</C> and <C>%B</C> the
            month&apos;s short and long name, <C>%Y</C> the year.
          </li>
          <li>
            <Strong>
              <C>date.today()</C> and <C>datetime.now()</C> are the visitor&apos;s
            </Strong>
            : their clock and their timezone, as Python&apos;s are the computer&apos;s it runs on.
          </li>
          <li>
            <Strong>Mistakes are Python&apos;s errors:</Strong> <C>date(2026, 2, 30)</C> raises{" "}
            <C>ValueError: day 30 must be in range 1..28 for month 2 in year 2026</C>, and <C>day + 1</C> raises a{" "}
            <C>TypeError</C>: add a <C>timedelta</C>, not a number.
          </li>
        </List>
      </Part>

      <Part id="counting" kind="concept" title="Counting and grouping">
        <P>
          A <C>Counter</C> is a dict that counts. Give it a list, or <C>update</C> it with more, and ask for the most
          common:
        </P>
        <CodeBlock
          lang="python"
          code={`from collections import Counter
from statistics import mean, median

words = ["rain", "walk", "rain", "bread", "walk", "rain"]
counts = Counter(words)
counts["rain"]                  # 3
counts["snow"]                  # 0: a missing key counts as none
counts.most_common(2)           # [('rain', 3), ('walk', 2)]

mean([12, 13, 9])               # 11.333333333333334
median([12, 13, 9])             # 12`}
        />
        <P>
          <C>groupby</C> from <C>itertools</C> puts neighbours with the same key together, so sort by the key first. To
          group days into weeks, use the Monday each day belongs to:
        </P>
        <CodeBlock
          lang="python"
          code={`from datetime import timedelta
from itertools import groupby


def week_of(day):
    return day - timedelta(days=day.weekday())


for monday, group in groupby(sorted(days), key=week_of):
    n = len(list(group))
    ...`}
        />
        <Callout kind="tip" title="Write list(group), as Python needs">
          In spidder, <C>groupby</C> and the rest of <C>itertools</C> give lists, so <C>len(group)</C> works. In CPython
          they give iterators, which have no <C>len()</C>. Write <C>len(list(group))</C>: it works in both, and your code
          stays Python.
        </Callout>
      </Part>

      <Part id="text" kind="concept" title="Patterns and JSON">
        <P>
          <C>re</C> finds patterns in text. The pattern is read as Python reads it, so <C>\w</C> matches letters of any
          alphabet and an emoji counts as one character, as in Python, not as JavaScript would have it:
        </P>
        <CodeBlock
          lang="python"
          code={`import re

re.findall(r"[a-z']+", "Rain, then the river's roar.".lower())
# ['rain', 'then', 'the', "river's", 'roar']

re.sub(r"\\s+", " ", "too    many   spaces")      # 'too many spaces'

m = re.search(r"(\\d{4})-(\\d{2})", "Back in 2026-12")
m.group(1) if m else None                       # '2026'`}
        />
        <P>
          <C>json.dumps</C> turns lists and dicts into text, and <C>json.loads</C> turns text back. Text someone pasted
          may not be JSON at all, so catch the error, which carries Python&apos;s message, line and column:
        </P>
        <CodeBlock
          lang="python"
          code={`import json

json.dumps({"day": "2026-12-18", "mood": "good"})
# '{"day": "2026-12-18", "mood": "good"}'


def read(text):
    try:
        return json.loads(text)
    except json.JSONDecodeError as error:
        return f"That isn't JSON: {error}"


read("[1, 2")       # "That isn't JSON: Expecting ',' delimiter: line 1 column 6 (char 5)"`}
        />
        <P>
          A date isn&apos;t JSON, in Python or here: <C>json.dumps(date.today())</C> raises <C>TypeError</C>. Write it
          as text with <C>day.isoformat()</C>, and read it back with <C>date.fromisoformat(text)</C>.
        </P>
      </Part>

      <Part id="random" kind="concept" title="Random picks">
        <P>
          <C>random.choice(items)</C> picks one, <C>randint(1, 6)</C> rolls a die, and{" "}
          <C>sample(items, len(items))</C> gives a shuffled copy. It is CPython&apos;s own generator, so after{" "}
          <C>random.seed(42)</C> every call gives the numbers CPython gives, which is handy in a test.
        </P>
        <P>
          <C>random.shuffle(items)</C> is different: it changes the list itself. As with <C>append</C> in{" "}
          <A href={chapterHref("helpers")}>Helpers</A>, only a helper may do that, to a list it made. On state, the
          compiler stops you and suggests <C>sample</C>.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a journal">
        <Step n={1} title="Write it">
          <P>
            A journal with one entry per day. It steps between days, saves what you write, counts your words, groups
            entries by week, and exports and imports the lot as JSON:
          </P>
          <CodeBlock lang="python" title="journal.py" code={journal.python} />
          <List>
            <li>
              <Strong>
                <C>datetime</C>:
              </Strong>{" "}
              each entry&apos;s day is a <C>date</C>, and so is the day you are looking at, in state. ◀ and ▶ add or
              take <C>ONE_DAY</C>, and <C>(day - entries[0][&quot;day&quot;]).days</C> counts the days since the first
              entry. The ◀ handler sets the draft first: a handler reads state as it is when each call runs, so after{" "}
              <C>set_day</C>, <C>day</C> would already be the new day.
            </li>
            <li>
              <Strong>
                <C>re</C> and <C>Counter</C>:
              </Strong>{" "}
              <C>words</C> finds the words in an entry, and <C>top_words</C> counts the long ones across every entry
              into a <C>Counter</C> it made, then asks for the three most common.
            </li>
            <li>
              <Strong>
                <C>statistics</C>:
              </Strong>{" "}
              <C>lengths</C> gives the mean and median length. The median is formatted with <C>:.1f</C>, so it
              always shows one decimal place, whether the middle length is a whole number or not.
            </li>
            <li>
              <Strong>
                <C>itertools.groupby</C>:
              </Strong>{" "}
              <C>by_week</C> sorts the entries, then groups them by the Monday of their week.
            </li>
            <li>
              <Strong>
                <C>json</C>:
              </Strong>{" "}
              <C>export</C> writes each date with <C>isoformat()</C>, and <C>import_entries</C> catches bad JSON and
              entries without a <C>day</C> or <C>text</C>, returning a message instead.
            </li>
            <li>
              <Strong>
                <C>random</C>:
              </Strong>{" "}
              <C>Another prompt</C> picks one of <C>PROMPTS</C>.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Step back to a day with no entry, write something, and save it: the count, the averages and the weeks
            change. Copy the JSON into the box below it and import it, or paste <C>[1, 2</C> to see the error.
          </P>
          <LiveExample src="/live/learn/journal.js" exportName="Journal" title="journal.py, compiled and running" />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={journal.explain} />
          <P>
            The modules add no wires of their own. A helper that calls them updates when its arguments do, like any
            helper: <C>top_words(entries)</C> is worked out again when <C>entries</C> changes, and not when you step to
            another day.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "stdlib_shuffle_state", label: "Shuffling state", file: "stdlib_shuffle_state.py", output: shuffleState },
              { id: "stdlib_defaultdict_lambda", label: "A lambda for defaultdict", file: "stdlib_defaultdict_lambda.py", output: defaultdictLambda },
              { id: "stdlib_not_compiled", label: "A function not compiled yet", file: "stdlib_not_compiled.py", output: notCompiled },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Shuffling state.</Strong> <C>random.shuffle(cards)</C> would change the list without its setter. Set
            a shuffled copy: <C>set_cards(random.sample(cards, len(cards)))</C>.
          </li>
          <li>
            <Strong>
              A lambda for <C>defaultdict</C>.
            </Strong>{" "}
            Pass the type: <C>defaultdict(list)</C> does what <C>defaultdict(lambda: [])</C> does.
          </li>
          <li>
            <Strong>A function that isn&apos;t compiled yet.</Strong> The error lists what the module does have.{" "}
            <C>math.gamma</C> is one; <A href="/docs/stdlib">Standard library</A> lists every function that is
            compiled, module by module.
          </li>
          <li>
            <Strong>A pattern JavaScript can&apos;t match.</Strong> Atomic groups <C>(?&gt;...)</C>, possessive repeats{" "}
            <C>a*+</C> and conditionals raise <C>re.error</C> when the pattern is used, with a message that says so.
            Rewrite the pattern without them.
          </li>
          <li>
            <Strong>
              <C>len(group)</C> from <C>groupby</C>.
            </Strong>{" "}
            It works in spidder but not in CPython, so the compiler won&apos;t warn you. Write{" "}
            <C>len(list(group))</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "An app imports `random` and calls only `randint`. What does its bundle get?",
              options: [
                { text: "All of random" },
                { text: "randint and the generator it uses", correct: true },
                { text: "Nothing: random runs on a server" },
              ],
              explanation: "An app ships only the functions it calls, and what they need.",
            },
            {
              question: "`day` is a date. How do you get the day after it?",
              options: [
                { text: "day + 1" },
                { text: "day + timedelta(days=1)", correct: true },
                { text: "day.next()" },
              ],
              explanation: "As in Python, a date adds a timedelta. day + 1 raises a TypeError.",
            },
            {
              question: "What does `json.loads(\"[1, 2\")` do?",
              options: [
                { text: "Returns [1, 2]" },
                { text: "Returns None" },
                { text: "Raises JSONDecodeError, with Python's message, line and column", correct: true },
              ],
              explanation: "It fails as CPython's does. Catch json.JSONDecodeError, or ValueError, which it is a kind of.",
            },
            {
              question: "How do you show a shuffled copy of the list `cards` in state?",
              options: [
                { text: "random.shuffle(cards)" },
                { text: "set_cards(random.sample(cards, len(cards)))", correct: true },
                { text: "cards.shuffle()" },
              ],
              explanation: "shuffle changes the list in place, which state can't allow. sample gives a new, shuffled list for the setter.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>Import Python&apos;s modules as you would in Python; an app ships only the functions it calls.</>,
            <>They give CPython&apos;s answers and raise its errors, checked call by call.</>,
            <>A <C>date</C> is a value: keep it in state, add a <C>timedelta</C>, format it in an f-string.</>,
            <><C>Counter</C>, <C>groupby</C> and <C>statistics</C> count, group and average; write <C>len(list(group))</C>.</>,
            <><C>re</C> reads patterns as Python does; <C>json.loads</C> raises <C>JSONDecodeError</C> for bad text.</>,
            <>What isn&apos;t compiled yet is a compile error that lists what is.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
