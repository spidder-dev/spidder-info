import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("time-and-ids");

export default async function Page() {
  const [planner, partialInName, notCompiled] = await Promise.all([
    readLearnDemo("planner"),
    readError("partial_in_name"),
    readError("stdlib_not_compiled"),
  ]);

  return (
    <ChapterLayout
      slug="time-and-ids"
      learn={[
        "show one moment in many time zones with zoneinfo, summer time included",
        "give things ids with uuid, and know when an id must stay the same",
        "keep the last few of something with a deque, and name a tuple's fields",
        "pass part of a call with functools.partial, and model a spread with NormalDist",
      ]}
    >
      <Part id="zones" kind="concept" title="One moment, many clocks">
        <P>
          A meeting at 15:00 in London is 16:00 in Paris all year, since the two change their clocks on the same day. In
          New York it is usually 10:00. But the United States moves its clocks three weeks before Europe in March, and a
          week after it in autumn, so for those weeks it is 11:00. Getting this right by hand means knowing every
          country&apos;s rules, which change. Python&apos;s <C>zoneinfo</C> knows them, and spidder compiles it:
        </P>
        <CodeBlock
          lang="python"
          code={`from datetime import datetime, timezone
from zoneinfo import ZoneInfo

start = datetime(2025, 3, 14, 15, tzinfo=timezone.utc)
local = start.astimezone(ZoneInfo("America/New_York"))
f"{local:%H:%M %Z %z}"        # '11:00 EDT -0400'`}
        />
        <Definition term="Time zone">
          A region&apos;s rules for its clocks: its offset from UTC, and when summer time starts and ends, over its
          whole history. <C>ZoneInfo(&quot;Europe/Paris&quot;)</C> names one from the IANA time zone database, the one
          every operating system and browser uses.
        </Definition>
        <P>
          A datetime in a zone has that zone&apos;s offset <Strong>at that moment</Strong>, so <C>astimezone()</C>,{" "}
          <C>utcoffset()</C>, <C>dst()</C>, <C>tzname()</C>, <C>isoformat()</C>, <C>%z</C> and <C>%Z</C> give CPython&apos;s
          answers. Two datetimes in the same zone subtract by their clocks, as in CPython:
        </P>
        <CodeBlock
          lang="python"
          code={`paris = ZoneInfo("Europe/Paris")
before = datetime(2025, 3, 29, 12, tzinfo=paris)   # 12:00 CET, the day before the change
after = before + timedelta(days=1)                 # 12:00 CEST, a day later on the clock

after - before                                     # 1 day, 0:00:00
after.astimezone(timezone.utc) - before.astimezone(timezone.utc)   # 23:00:00: an hour was skipped
datetime(2025, 3, 30, 2, 30, tzinfo=paris).isoformat()            # '2025-03-30T02:30:00+01:00'`}
        />
        <P>
          The last line is a time that never happened in Paris: clocks jumped from 02:00 to 03:00. As PEP 495 says, it
          takes the offset its <C>fold</C> picks, <C>+01:00</C> for the default <C>fold=0</C>. Every result here was
          checked against CPython.
        </P>
        <Callout kind="note" title="The rules come from the browser">
          The offsets are the browser&apos;s own copy of the database, as CPython reads the machine&apos;s. A zone whose
          rules changed recently gives the old offset in an old browser, as it would on an old machine. An unknown key
          raises <C>ZoneInfoNotFoundError</C>, which is a <C>KeyError</C>.
        </Callout>
        <H3>The time, and timing</H3>
        <P>
          <C>time.time()</C> is seconds since 1970. <C>time.perf_counter()</C> and <C>time.monotonic()</C> are a clock
          for measuring how long something takes, which never goes backwards:
        </P>
        <CodeBlock
          lang="python"
          code={`started = time.perf_counter()
...
took = time.perf_counter() - started      # seconds, as a float`}
        />
        <P>
          Browsers round this clock, to 0.1 ms or coarser, to make timing attacks harder. <C>time.sleep()</C> is not
          compiled: it would freeze the page. To do something later, use <C>after(seconds, fn)</C> from{" "}
          <A href={chapterHref("lifetime")}>Lifetime</A>.
        </P>
      </Part>

      <Part id="ids" kind="concept" title="Ids that are unique, and ids that stay">
        <P>
          A list row needs a <A href={chapterHref("lists")}>key</A> that is its own and doesn&apos;t change. A name
          isn&apos;t always unique. A UUID is a 128-bit id, written as 36 characters:
        </P>
        <CodeBlock
          lang="python"
          code={`import uuid

str(uuid.uuid4())     # random: '9f0c1e1a-...', different every call
uuid.uuid5(uuid.NAMESPACE_URL, "https://www.iana.org/time-zones/Europe/Paris")
                      # from a name: 'ed158a2e-9e3f-51b0-82df-3ffddaedd443', the same every time, in CPython too`}
        />
        <Table
          head={["Kind", "Made from", "Use it for"]}
          rows={[
            [<C key="a">uuid4()</C>, "The browser's secure random numbers", "Something new: a note, an order. Make it once, when the thing is made, and keep it with it."],
            [<C key="a">uuid5(namespace, name)</C>, "A SHA-1 hash of the name, as CPython's", "Something that already has a unique name: the same name always gives the same id."],
          ]}
        />
        <Callout kind="warning" title="Never make a random key in the view">
          <C>li(name, key=str(uuid.uuid4()))</C> compiles, but every row gets a new key each time the list changes, so
          every row is thrown away and built again. We checked: adding one name to a two-name list replaced all three{" "}
          <C>li</C> elements. A key must come from the item. The demo below gets its keys from <C>uuid5</C> of each
          zone&apos;s name.
        </Callout>
        <P>
          A UUID prints as CPython&apos;s, compares, sorts and can be a dict key, and has <C>.hex</C>, <C>.version</C>{" "}
          and <C>.urn</C>. <C>uuid1()</C> and <C>uuid3()</C> aren&apos;t compiled yet.
        </P>
      </Part>

      <Part id="collections" kind="concept" title="Queues, named tuples and partial">
        <H3>deque: the last few, or first in, first out</H3>
        <CodeBlock
          lang="python"
          code={`from collections import deque

recent = deque(maxlen=3)
for page in ["home", "docs", "learn", "blog"]:
    recent.append(page)
recent                 # deque(['docs', 'learn', 'blog'], maxlen=3): the oldest fell off

line = deque([1, 2, 3, 4])
line.rotate(1)         # deque([4, 1, 2, 3])
line.popleft()         # 4`}
        />
        <P>
          A <C>deque</C> adds and takes at both ends, and with <C>maxlen</C> a full one drops from the other end. Like a
          list, a helper changes only one it made: the demo&apos;s <C>remember</C> makes a deque from the list in state,
          appends, and gives back a list.
        </P>
        <H3>Named tuples</H3>
        <CodeBlock
          lang="python"
          code={`from collections import namedtuple
from typing import NamedTuple

Card = namedtuple("Card", "rank suit")
ace = Card("A", "♠")
ace.rank, ace[1]               # 'A', '♠'
rank, suit = ace               # unpacks
ace._replace(suit="♥")         # Card(rank='A', suit='♥')
ace == ("A", "♠")              # True

class Slot(NamedTuple):        # the same, with types, defaults and methods
    city: str
    time: str
    awake: bool`}
        />
        <P>
          A named tuple is a tuple whose items also have names. It can&apos;t change, prints as CPython&apos;s, and can
          be a dict key. Use one for a small group of values a function returns.
        </P>
        <H3>partial: a call with some arguments filled in</H3>
        <CodeBlock
          lang="python"
          code={`from functools import partial

list(map(partial(power, exponent=2), [1, 2, 3]))    # [1, 4, 9]
button("08:00", on_click=partial(pick, 8))           # the same as lambda: pick(8)`}
        />
        <P>
          spidder reads <C>partial(f, ...)</C> as the lambda it stands for, so it goes wherever a lambda goes: a handler,
          a callback, a <C>key=</C>, or <C>map()</C>&apos;s function. It costs what the lambda costs. One difference
          from CPython: its arguments are read when it is called, as a lambda&apos;s are, not when <C>partial()</C>{" "}
          runs.
        </P>
        <H3>NormalDist: a spread of values</H3>
        <CodeBlock
          lang="python"
          code={`from statistics import NormalDist

heights = NormalDist(mu=170, sigma=8)
heights.cdf(180)               # 0.894: the share shorter than 180
heights.inv_cdf(0.9)           # 180.3: the height 90% are under

scores = NormalDist.from_samples([72, 85, 90, 64, 78])
scores.mean, scores.stdev      # 77.8, 10.31
scores.zscore(90)              # 1.18`}
        />
        <P>
          The values are rounded here as the page prints them, <C>f&quot;{"{x:.3f}"}&quot;</C>; each was checked
          against CPython.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a meeting planner">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="planner.py" code={planner.python} />
          <List>
            <li>
              <C>start</C> is the meeting&apos;s time in UTC, a computed value from the day and the hour.{" "}
              <C>slots</C> works out each city&apos;s clock from it, a <C>Slot</C> named tuple each.
            </li>
            <li>
              Each row&apos;s key is <C>city_id(key)</C>: a <C>uuid5</C> of the zone&apos;s name, the same each time, so
              a row keeps its element when the hour changes and only its text is written.
            </li>
            <li>
              The day buttons and the time buttons use <C>partial</C>; the slider uses a lambda, because it gives a
              value to convert first.
            </li>
            <li>
              <C>pick</C> sets the hour and remembers it, through a <C>deque(maxlen=3)</C>.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Pick Fri 14 Mar and 13:00: New York is <C>09:00 EDT</C>, four hours behind, while London is{" "}
            <C>13:00 GMT</C>. Switch to Tue 01 Apr: London is <C>BST</C> and Paris <C>CEST</C>, and the gap to New York is
            five hours again. On Tue 04 Nov, New York is back on <C>EST</C> and Sydney is in its summer, <C>AEDT</C>. Add
            Tokyo, Sydney and Los Angeles to find an hour that suits more of them.
          </P>
          <LiveExample src="/live/learn/planner.js" exportName="Planner" title="planner.py, compiled and running" />
          <P>
            We ran all three days at all three times, with all seven cities, in the browser and in CPython: the 63
            rows were the same, names and offsets included.
          </P>
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={planner.explain} />
          <P>
            <C>day</C> and <C>hour</C> both feed <C>start</C>, which feeds <C>slots</C>. <C>others</C>, the cities you
            could still add, has no wires: only the <C>add</C> handler reads it.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "partial_in_name", label: "A partial kept in a name", file: "partial_in_name.py", output: partialInName },
              { id: "stdlib_not_compiled", label: "A function not compiled yet", file: "stdlib_not_compiled.py", output: notCompiled },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>A partial kept in a name.</Strong> <C>square = partial(power, exponent=2)</C> in a helper is refused,
            as a lambda kept in a name is. Write it where it is used, or define a function:{" "}
            <C>def square(x): return power(x, 2)</C>.
          </li>
          <li>
            <Strong>A datetime with no zone.</Strong> <C>datetime(2025, 3, 14, 15)</C> has no <C>tzinfo</C>, and{" "}
            <C>astimezone()</C> takes it as the computer&apos;s own local time, as CPython does: the visitor&apos;s, in a
            browser. 15:00 with no zone is 06:00 UTC for a visitor in Tokyo and 19:00 UTC for one in New York. Always give{" "}
            <C>tzinfo=</C> for a moment that means the same everywhere.
          </li>
          <li>
            <Strong>A random key in the view.</Strong> <C>key=str(uuid.uuid4())</C> rebuilds every row on every change.
            Make the id when the item is made, or use <C>uuid5</C>.
          </li>
          <li>
            <Strong>Waiting with <C>time.sleep()</C>.</Strong> It isn&apos;t compiled. Use <C>after(3, hide)</C>.
          </li>
          <li>
            <Strong>A function not compiled yet.</Strong> The error names the module and lists what is.{" "}
            <A href="/docs/stdlib">The standard library reference</A> has every name.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "`datetime(2025, 3, 14, 15, tzinfo=timezone.utc).astimezone(ZoneInfo(\"Europe/Paris\"))`. What time is it in Paris?",
              options: [
                { text: "17:00, because Paris is two hours ahead in summer" },
                { text: "16:00: on 14 March Paris is still on CET, an hour ahead", correct: true },
                { text: "15:00: astimezone keeps the clock time" },
              ],
              explanation: "Europe moves its clocks on the last Sunday of March, so on 14 March Paris is UTC+1.",
            },
            {
              question: "Which UUID gives the same id for the same name every time?",
              options: [
                { text: "uuid4()" },
                { text: "uuid5(namespace, name)", correct: true },
              ],
              explanation: "uuid5 is a hash of the name. uuid4 is random.",
            },
            {
              question: "`deque([1, 2, 3], maxlen=3).append(4)`. What does it hold?",
              options: [
                { text: "[1, 2, 3, 4]" },
                { text: "[2, 3, 4]", correct: true },
                { text: "An error: it's full" },
              ],
              explanation: "A full deque drops from the other end.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>ZoneInfo(&quot;Europe/Paris&quot;)</C> gives a zone&apos;s offset at each moment, summer time included,
              with CPython&apos;s answers.
            </>,
            <>
              <C>uuid4()</C> makes a new random id; <C>uuid5()</C> the same id for the same name. Keys come from the item,
              never from a call in the view.
            </>,
            <>
              <C>deque(maxlen=n)</C> keeps the last n; named tuples are tuples with names; <C>partial</C> is a lambda
              written shorter.
            </>,
            <>
              <C>NormalDist</C> answers questions about a spread of values: shares, percentiles and z-scores.
            </>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
