import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("match-and-generators");

/** An exported function of the compiled module, from its first line to its closing brace. */
function exported(code: string, name: string): string {
  const lines = code.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`export function ${name}(`) || line.startsWith(`export function* ${name}(`));
  if (start < 0) return `// ${name} not found`;
  const end = lines.findIndex((line, i) => i > start && line === "}");
  return lines.slice(start, end + 1).join("\n");
}

export default async function Page() {
  const [commands, starArgs, count, helperChange] = await Promise.all([
    readLearnDemo("commands"),
    readError("component_star_args"),
    readError("itertools_count"),
    readError("helper_change"),
  ]);

  return (
    <ChapterLayout
      slug="match-and-generators"
      learn={[
        "choose by the shape of a value with match: literals, sequences, mappings, classes, guards and alternatives",
        "write generators with yield, and know when spidder takes them a value at a time",
        "unpack with *, merge with **, and take any number of arguments with *args and **kwargs",
        "write comprehensions with several for clauses, and dicts whose keys aren't strings",
      ]}
    >
      <Part id="match" kind="concept" title="match: choose by shape">
        <P>
          An <C>if</C> chain asks questions about a value one at a time. <C>match</C> describes what the value looks
          like, and takes the values out of it in the same step. The command box in this chapter reads what someone typed
          as a list of words:
        </P>
        <CodeBlock
          lang="python"
          code={`match words:
    case []:
        ...                                   # nothing typed
    case ["add", name]:
        ...                                   # two words, the first "add"
    case ["add", name, qty] if qty.isdigit():
        ...                                   # three, and the last a number
    case ["remove" | "rm", name]:
        ...                                   # either verb
    case [verb, *rest]:
        ...                                   # anything else`}
        />
        <Definition term="Pattern">
          What a <C>case</C> describes: the shape a value must have to match, with names for the parts to take out.{" "}
          <C>[&quot;add&quot;, name]</C> matches a list of two items whose first is <C>&quot;add&quot;</C>, and sets{" "}
          <C>name</C> to the second.
        </Definition>
        <P>
          Cases are tried from the top, and the first that matches runs. If none does, nothing runs, and a function that
          ends there returns <C>None</C>. Every kind of pattern Python has is compiled:
        </P>
        <Table
          head={["Pattern", "Matches", "Example"]}
          rows={[
            ["A value", <>An equal value: strs, numbers, <C key="a">None</C>, <C key="b">True</C>, <C key="c">False</C></>, <C key="a">case &quot;clear&quot;:</C>],
            ["A name", <>Anything, and names it</>, <C key="a">case other:</C>],
            [<C key="a">_</C>, "Anything, named nothing", <C key="a">case _:</C>],
            ["A sequence", <>A list or tuple of that length. <C key="a">*rest</C> takes the remaining items. Never a <C key="b">str</C>.</>, <C key="a">case [first, *rest]:</C>],
            ["A mapping", <>A dict with those keys, and maybe others. <C key="a">**rest</C> takes the others.</>, <C key="a">{"case {\"type\": \"added\", \"name\": name}:"}</C>],
            ["A class", <>An instance of the class, with those attributes, or of a builtin type</>, <><C key="a">case Point(x=0, y=y):</C>, <C key="b">case int(n):</C></>],
            [<C key="a">|</C>, "Any of the alternatives", <C key="a">case &quot;remove&quot; | &quot;rm&quot;:</C>],
            [<C key="a">as</C>, "The pattern, and names the whole value", <C key="a">case str() as s:</C>],
            [<><C key="a">if</C> after a case: a guard</>, "The pattern, and only if the condition holds too; otherwise the next case is tried", <C key="a">case [&quot;add&quot;, n, q] if q.isdigit():</C>],
          ]}
        />
        <H3>Classes, and the order of cases</H3>
        <CodeBlock
          lang="python"
          code={`@dataclass
class Point:
    x: int
    y: int

def where(point):
    match point:
        case Point(x=0, y=0):
            return "origin"
        case Point(x=0, y=y):
            return f"on the y axis at {y}"
        case Point(x, y) if x == y:            # by position: a dataclass's fields, in order
            return f"on the diagonal at {x}"
        case Point():
            return "somewhere else"

def kind(value):
    match value:
        case bool():                           # before int(): True is an int too
            return "a bool"
        case int(n) | float(n) if n < 0:
            return "negative"
        case int():
            return "an int"
        case {"id": id, **rest}:
            return f"id {id} and {len(rest)} more"`}
        />
        <P>
          <C>where(Point(2, 2))</C> is <C>&quot;on the diagonal at 2&quot;</C>. <C>kind(True)</C> is{" "}
          <C>&quot;a bool&quot;</C> only because <C>case bool():</C> comes first: <C>True</C> is an <C>int</C> as well,
          so below <C>case int():</C> it would be <C>&quot;an int&quot;</C>, in CPython and in spidder alike. The
          results in this chapter&apos;s comments were each run in CPython and in the browser, and came out the same.
        </P>
      </Part>

      <Part id="generators" kind="concept" title="Generators: values one at a time">
        <P>
          A function with <C>yield</C> in it is a generator. Calling it runs nothing yet: it gives an object that runs
          the function up to the next <C>yield</C> each time a value is asked for.
        </P>
        <Definition term="Generator">
          A function that gives its values one at a time, with <C>yield</C>, and waits between them.{" "}
          <C>yield from xs</C> gives each value of <C>xs</C> in turn.
        </Definition>
        <CodeBlock
          lang="python"
          code={`def receipt(items):
    for name, qty in sorted(items.items()):
        yield f"{qty:>3} × {name}"
    yield from ["", f"{sum(items.values())} in all"]

[li(line) for line in receipt(items)]      # in the view: a row per line`}
        />
        <P>
          spidder compiles it to a JavaScript generator, which works the same way. Here is <C>receipt</C> from this
          chapter&apos;s demo:
        </P>
        <CodeBlock lang="javascript" title="commands.js (compiled)" code={exported(commands.compiled, "receipt")} />
        <H3>A value at a time, or all at once</H3>
        <P>
          A generator can go on for ever, and that&apos;s fine as long as whatever reads it stops asking. <C>for</C>,{" "}
          <C>next()</C>, <C>yield from</C>, <C>in</C>, <C>any()</C> and <C>all()</C> take one value at a time:
        </P>
        <CodeBlock
          lang="python"
          code={`def naturals():
    n = 1
    while True:
        yield n
        n += 1

def first_square_over(limit):
    for n in naturals():             # stops at 8: the loop returns
        if n * n > limit:
            return n

numbers = naturals()
first = [next(numbers) for _ in range(3)]    # [1, 2, 3]
second = [next(numbers) for _ in range(3)]   # [4, 5, 6]: it goes on from where it stopped`}
        />
        <P>
          The other builtins, <C>list()</C>, <C>sum()</C>, <C>sorted()</C>, <C>zip()</C> and the rest, take{" "}
          <Strong>all of it</Strong> first. So does a generator expression, <C>sum(x * x for x in xs)</C>, which spidder
          makes into a whole list. Give those a generator that ends.
        </P>
        <Callout kind="warning" title="An endless generator, read whole, never returns">
          <C>list(naturals())</C> loops for ever and freezes the tab, as it would hang CPython. <C>itertools.count()</C>{" "}
          is refused for that reason: write a generator of your own, and read it with a loop that stops.
        </Callout>
      </Part>

      <Part id="unpacking" kind="concept" title="Unpacking, *args and **kwargs">
        <P>
          A star takes the rest of a sequence, and two stars the rest of a dict. They work wherever Python allows them:
        </P>
        <CodeBlock
          lang="python"
          code={`first, *middle, last = [1, 2, 3, 4, 5]    # 1, [2, 3, 4], 5
a, b = b, a                                # swap
for i, (name, qty) in enumerate(pairs):    # nested
    ...
merged = {**defaults, **chosen}            # the later one wins
joined = [*middle, *extra]
verb, *rest = text.split()
if (n := len(xs)) > 2:                     # := names a value in a helper's condition
    ...`}
        />
        <P>A helper takes any number of arguments, as a Python function does:</P>
        <CodeBlock
          lang="python"
          code={`def total(*amounts, scale=1, **extra):
    return sum(amounts) * scale + len(extra)

total(1, 2, 3, scale=2)        # 12
total(*[1, 2], tip=1)          # 4`}
        />
        <P>
          A <Strong>component</Strong> is different: its parameters are its props, each checked by name and type where
          it is used, so <C>**kwargs</C> is refused there, and a <C>*</C> parameter holds elements, its children (see{" "}
          <A href="/docs/children">Children</A>). For values, take a list:{" "}
          <C>Tags(names=[&quot;new&quot;, &quot;sale&quot;])</C>.
        </P>
        <H3>Functions inside functions</H3>
        <P>
          A helper may define its own functions, recursive ones too, and <C>nonlocal</C> lets an inner one change the
          outer one&apos;s name:
        </P>
        <CodeBlock
          lang="python"
          code={`def counted():
    count = 0

    def bump():
        nonlocal count
        count += 1
        return count

    return [bump(), bump(), bump(), count]    # [1, 2, 3, 3]`}
        />
        <P>
          An inner function is called where it is defined. Returning one for someone else to call later isn&apos;t
          compiled yet.
        </P>
      </Part>

      <Part id="comprehensions" kind="concept" title="Comprehensions, and keys that aren't strings">
        <P>
          Comprehensions take several <C>for</C> and <C>if</C> clauses, and make lists, dicts and sets:
        </P>
        <CodeBlock
          lang="python"
          code={`[(r, c) for r in range(3) for c in range(3) if r < c]   # [(0, 1), (0, 2), (1, 2)]
{w: len(w) for w in words}                               # a dict
sorted({w[0] for w in words})                            # a set, sorted
[x for row in grid for x in row]                         # a grid, flattened`}
        />
        <P>
          A dict&apos;s keys keep their type. The demo groups the list by quantity, so its keys are ints, and they sort
          as numbers:
        </P>
        <CodeBlock
          lang="python"
          code={`by_qty = {}
for name, qty in items.items():
    by_qty.setdefault(qty, []).append(name)

sorted(by_qty)                    # [1, 2, 12]
sorted(str(k) for k in by_qty)    # ['1', '12', '2']: what you'd get if they had become strings
1 in by_qty, "1" in by_qty        # True, False`}
        />
        <P>
          Ints, floats, <C>True</C> and <C>False</C>, <C>None</C>, tuples of them, dates, enum members and frozen
          records can all be keys, as in Python: <C>{"{(0, 0): \"start\"}"}</C> is a grid. A list or a dict can&apos;t, and
          raises <C>TypeError</C>.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a command box">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="commands.py" code={commands.python} />
          <List>
            <li>
              <C>apply</C> matches the words against each command&apos;s shape. It copies the list first,{" "}
              <C>mine = dict(items)</C>, because the dict it is given is the component&apos;s state, and a helper never
              changes what it is given.
            </li>
            <li>
              It returns two values, the new list and an <Strong>event</Strong>, a dict that says what happened.{" "}
              <C>describe</C> turns an event into a line of the log with mapping patterns: a <C>qty</C> of 1 reads
              differently from any other.
            </li>
            <li>
              <C>receipt</C> is a generator; the view makes a row for each line it gives.
            </li>
            <li>
              <C>by_qty</C> is a block in the component&apos;s body, as in{" "}
              <A href={chapterHref("step-by-step")}>the last chapter</A>: worked out again each time the list changes.
            </li>
            <li>
              <C>run</C> is a handler: it unpacks what <C>apply</C> gives, and puts the event at the top of the log with{" "}
              <C>[event, *log][:4]</C>.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Try <C>add bread</C>, <C>add eggs 3</C> and <C>add jam x</C>. The last one fails the guard,{" "}
            <C>qty.isdigit()</C>, so the next cases are tried and <C>[verb, *rest]</C> catches it. Then{" "}
            <C>rm milk</C> twice, <C>rename tea to coffee</C>, and <C>clear</C> twice. The second clear finds nothing:
            the event&apos;s count is <C>0</C>, which picks its own case in <C>describe</C>.
          </P>
          <LiveExample src="/live/learn/commands.js" exportName="Commands" title="commands.py, compiled and running" />
          <P>
            Those eleven commands were also run through CPython, with the same helpers: the receipt, the groups and
            the log came out the same at every step.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "component_star_args", label: "*args as values on a component", file: "component_star_args.py", output: starArgs },
              { id: "itertools_count", label: "A sequence that never ends", file: "itertools_count.py", output: count },
              { id: "helper_change", label: "Changing what a helper is given", file: "helper_change.py", output: helperChange },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong><C>*args</C> as values on a component.</Strong> On a component, <C>*names</C> holds elements, its
            children, so it can&apos;t be looped over. For values, give it a list prop. A helper can take{" "}
            <C>*args</C>.
          </li>
          <li>
            <Strong>A sequence that never ends.</Strong> <C>itertools.count()</C> is refused, because spidder gives{" "}
            itertools&apos; results as whole lists. Write a generator, and read it with a loop that stops.
          </li>
          <li>
            <Strong>Changing what a helper is given.</Strong> <C>apply</C> copies the list before changing it. Without{" "}
            <C>mine = dict(items)</C>, it would change the component&apos;s state in place, and the compiler stops it.
          </li>
          <li>
            <Strong>Cases in the wrong order.</Strong> A case that matches more, such as <C>case [verb, *rest]:</C>,
            placed above one that matches less, catches its values first. This isn&apos;t an error, in Python or
            spidder: put the narrow cases first.
          </li>
          <li>
            <Strong>A <C>str</C> isn&apos;t a sequence pattern.</Strong> <C>case [first, *rest]:</C> never matches{" "}
            <C>&quot;hello&quot;</C>. Match <C>text.split()</C> or <C>list(text)</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "`case [\"add\", name, qty] if qty.isdigit():` and someone types `add jam x`. What happens?",
              options: [
                { text: "A ValueError" },
                { text: "The guard fails, so the next cases are tried", correct: true },
                { text: "name is jam and qty is None" },
              ],
              explanation: "The pattern matches, but the guard is false, so the case doesn't run and matching goes on below it.",
            },
            {
              question: "`for n in naturals():` where naturals yields 1, 2, 3, ... for ever, and the loop returns at 8. Does it finish?",
              options: [
                { text: "Yes: a for loop asks for one value at a time", correct: true },
                { text: "No: spidder makes the whole list first" },
              ],
              explanation: "for, next(), in, any() and all() take a generator a value at a time. list(), sum() and the like take all of it.",
            },
            {
              question: "`{1: \"a\"}`. What is `\"1\" in d`?",
              options: [
                { text: "True" },
                { text: "False: keys keep their type", correct: true },
              ],
              explanation: "As in Python, 1 and \"1\" are different keys. (1, 1.0 and True are one.)",
            },
            {
              question: "Where can you write `def f(*args)`?",
              options: [
                { text: "On a component and on a helper" },
                { text: "On a helper; a component's parameters are its props", correct: true },
                { text: "Nowhere yet" },
              ],
              explanation: "Props are checked by name where a component is used, so a component takes no *args or **kwargs.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>match</C> picks the first case whose pattern fits: values, sequences, mappings, classes,{" "}
              <C>|</C>, <C>as</C> and <C>if</C> guards all work.
            </>,
            <>
              A generator gives values with <C>yield</C>. Loops, <C>next()</C> and <C>in</C> take it a value at a time;
              <C> list()</C>, <C>sum()</C> and generator expressions take all of it.
            </>,
            <>
              <C>*</C> and <C>**</C> unpack and merge; helpers take <C>*args</C> and <C>**kwargs</C>, components
              don&apos;t.
            </>,
            <>Comprehensions take several clauses, and a dict&apos;s keys keep their type.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
