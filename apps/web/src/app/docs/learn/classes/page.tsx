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

export const metadata = chapterMetadata("classes");

/** One exported class of the compiled module, from its line to the end of its options. */
function compiledClass(code: string, name: string): string {
  const lines = code.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`export const ${name} = `));
  if (start < 0) return `// ${name} not found`;
  const end = lines.findIndex((line, i) => i >= start && line.startsWith("}, {"));
  return lines.slice(start, end + 1).join("\n");
}

/** Some methods of a compiled class, each from its first line to its closing brace. */
function methods(code: string, names: string[]): string {
  const lines = code.split("\n");
  return names
    .map((name) => {
      const start = lines.findIndex((line) => new RegExp(`^ {2}(get |static )?${name}\\(`).test(line));
      if (start < 0) return `// ${name} not found`;
      const end = lines.findIndex((line, i) => i > start && line === "  }");
      return lines
        .slice(start, end + 1)
        .map((line) => line.slice(2))
        .join("\n");
    })
    .join("\n");
}

export default async function Page() {
  const [budget, changeMethod, changeAttr, inFunction, recordAssign] = await Promise.all([
    readLearnDemo("budget"),
    readError("class_change_method"),
    readError("class_change_attr"),
    readError("class_in_function"),
    readError("record_assign"),
  ]);

  return (
    <ChapterLayout
      slug="classes"
      learn={[
        "write classes with __init__, methods, properties, class methods and a base class",
        "make your objects work with +, <, sorted, str and len, through Python's dunder methods",
        "use dataclasses with methods, enums and error classes of your own",
        "keep an object in state, and change it the way spidder needs: with methods that return a new one",
      ]}
    >
      <Part id="why" kind="concept" title="Your own types">
        <P>
          Dicts carry data well, but they can&apos;t carry rules. An amount of money stored as a float drifts:{" "}
          <C>0.1 + 0.2</C> is <C>0.30000000000000004</C>, in Python and in JavaScript. Stored as whole cents in a class
          of its own, it can add up exactly, print with two decimals, refuse to be mixed with a plain number, and sort
          by size. Then everything that uses it gets those rules for free.
        </P>
        <P>
          From spidder 0.19.0 you write such a class as you would for CPython, at the top of a file:
        </P>
        <CodeBlock
          lang="python"
          code={`class Money:
    """An amount in cents, so 0.10 + 0.20 is exactly 0.30."""

    def __init__(self, cents=0):
        self.cents = cents

    @classmethod
    def parse(cls, text):
        return cls(round(float(text) * 100))

    def __add__(self, other):
        return Money(self.cents + other.cents)

    def __lt__(self, other):
        return self.cents < other.cents

    def __str__(self):
        return f"{self.cents / 100:,.2f}"`}
        />
        <P>
          <C>Money.parse(&quot;0.10&quot;) + Money.parse(&quot;0.20&quot;)</C> is <C>Money(30)</C>, and{" "}
          <C>str()</C> of it is <C>&quot;0.30&quot;</C>.
        </P>
        <Definition term="Dunder method">
          A method whose name starts and ends with two underscores, such as <C>__add__</C>. Python calls it for you:{" "}
          <C>a + b</C> calls <C>a.__add__(b)</C>, <C>str(a)</C> calls <C>a.__str__()</C>, and <C>sorted</C> compares with{" "}
          <C>__lt__</C>.
        </Definition>
      </Part>

      <Part id="what" kind="concept" title="What a class can have">
        <Table
          head={["Feature", "Example"]}
          rows={[
            [<><C key="a">__init__</C>, methods and attributes</>, <C key="a">self.cents = cents</C>],
            [<C key="a">@property</C>, <><C key="a">budget.left</C>, worked out each time it is read</>],
            [<><C key="a">@classmethod</C>, <C key="b">@staticmethod</C></>, <C key="a">Money.parse(&quot;12.50&quot;)</C>],
            ["Class attributes", <C key="a">LIMIT = 10</C>],
            [<>One base class, with <C key="a">super()</C></>, <C key="a">class Square(Shape):</C>],
            [<><C key="a">ABC</C> and <C key="b">@abstractmethod</C></>, "An abstract class can't be made, as in Python"],
          ]}
        />
        <P>And the dunder methods Python calls for you:</P>
        <Table
          head={["Write", "So that"]}
          rows={[
            [<><C key="a">__str__</C>, <C key="b">__repr__</C></>, <><C key="a">str(x)</C>, <C key="b">f&quot;{"{x}"}&quot;</C>, <C key="c">repr(x)</C>, and a list that prints <C key="d">x</C></>],
            [<><C key="a">__eq__</C>, <C key="b">__hash__</C></>, <><C key="a">==</C>, <C key="b">in</C>, a key in a dict, an item in a set. With neither, objects compare by identity, as in Python.</>],
            [<><C key="a">__lt__</C> or <C key="b">__gt__</C></>, <><C key="a">&lt;</C>, <C key="b">sorted</C>, <C key="c">min</C>, <C key="d">max</C></>],
            [<><C key="a">__add__</C>, <C key="b">__sub__</C>, <C key="c">__mul__</C>, <C key="d">__truediv__</C>, … and their <C key="e">__r…__</C> forms</>, <><C key="a">+ - * / // % | &amp;</C></>],
            [<><C key="a">__neg__</C>, <C key="b">__pos__</C>, <C key="c">__abs__</C></>, <><C key="a">-x</C>, <C key="b">+x</C>, <C key="c">abs(x)</C></>],
            [<><C key="a">__len__</C>, <C key="b">__bool__</C>, <C key="c">__contains__</C>, <C key="d">__getitem__</C></>, <><C key="a">len(x)</C>, <C key="b">if x:</C>, <C key="c">in</C>, <C key="d">x[i]</C></>],
            [<><C key="a">__iter__</C> and <C key="b">__next__</C></>, <><C key="a">for item in x:</C></>],
            [<><C key="a">__enter__</C> and <C key="b">__exit__</C></>, <><C key="a">with x:</C></>],
          ]}
        />
        <H3>Dataclasses, enums and errors</H3>
        <CodeBlock
          lang="python"
          code={`class Category(Enum):
    FOOD = "Food"
    TRAVEL = "Travel"

@dataclass(frozen=True)
class Expense:
    id: int
    what: str
    amount: Money
    category: Category

class OverBudget(ValueError):
    pass`}
        />
        <List>
          <li>
            A <Strong><C>@dataclass</C></Strong> may have methods, <C>__post_init__</C>, a base class,{" "}
            <C>order=True</C> and <C>frozen=True</C>. A frozen one can be a dict key. See{" "}
            <A href={chapterHref("helpers")}>Helpers</A> for records.
          </li>
          <li>
            An <Strong><C>Enum</C></Strong> gives <C>Category.FOOD</C>, <C>Category(&quot;Food&quot;)</C>,{" "}
            <C>Category[&quot;FOOD&quot;]</C>, <C>.name</C>, <C>.value</C>, <C>for c in Category</C> and{" "}
            <C>auto()</C>. Its members can be dict keys.
          </li>
          <li>
            An <Strong>error class</Strong> is raised and caught as Python&apos;s are: <C>except ValueError</C> catches
            an <C>OverBudget</C>, since it is one. Put the narrower <C>except</C> first.
          </li>
        </List>
        <P>Each compiles to a JavaScript class, or a description of one:</P>
        <CodeBlock
          lang="javascript"
          title="budget.js (compiled)"
          code={[compiledClass(budget.compiled, "Category"), compiledClass(budget.compiled, "Expense"), budget.compiled.split("\n").find((line) => line.startsWith("export const OverBudget")) ?? ""].join("\n\n")}
        />
      </Part>

      <Part id="changing" kind="concept" title="Objects in state: a new one, never changed">
        <P>
          You met the rule in <A href={chapterHref("events")}>Events</A>: a live value is never changed in place, it is
          replaced. A list in state gets a new list; an object in state gets a new object. If a handler could do{" "}
          <C>budget.expenses.append(x)</C>, the budget would change but no wire would hear of it, and the page would
          go stale.
        </P>
        <P>
          So a method that sets <C>self.x</C>, or changes one of its lists, may only be called on an object the
          function made itself. Anywhere else, such as on state or on a parameter, the call is a compile error. The way
          out is the one Python programmers use for values that shouldn&apos;t change: a method that{" "}
          <Strong>returns a new object</Strong>.
        </P>
        <CodeBlock
          lang="python"
          code={`def added(self, expense):
    """A new budget with one more expense: this one is never changed."""
    bigger = Budget(self.limit, self.expenses)     # made here, so it may change
    bigger.expenses.append(expense)
    if bigger.left < Money():
        raise OverBudget(f"That goes {-bigger.left} over the limit")
    return bigger

set_budget(budget.added(expense))                # in a handler`}
        />
        <P>
          <C>bigger</C> is made inside <C>added</C>, so appending to its list is fine. And its list is its own, because{" "}
          <C>__init__</C> always copies: <C>self.expenses = list(expenses) if expenses else []</C>. Without that copy,
          the new budget would share the old one&apos;s list, and the compiler would refuse the <C>append</C>.
        </P>
        <Callout kind="tip" title="Why this is good design anyway">
          An object that is never changed can be shared, compared and kept in a history safely. An undo button is a
          list of old budgets. This is the same idea as <C>replace(task, done=True)</C> for a dataclass.
        </Callout>
        <P>Here is <C>added</C> compiled, with the property it reads:</P>
        <CodeBlock lang="javascript" title="budget.js (compiled)" code={methods(budget.compiled, ["left", "added"])} />
      </Part>

      <Part id="build" kind="build" title="Build a budget">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="budget.py" code={budget.python} />
          <List>
            <li>
              <C>Money</C> keeps cents. <C>__eq__</C> and <C>__hash__</C> make two equal amounts one, <C>__neg__</C>{" "}
              gives <C>-bigger.left</C>, and <C>__str__</C> prints a minus sign and thousands separators.
            </li>
            <li>
              <C>Budget</C> has two properties, <C>spent</C> and <C>left</C>, and two methods that return a new budget,{" "}
              <C>added</C> and <C>removed</C>. <C>by_category</C> builds a dict keyed by enum members.
            </li>
            <li>
              The <C>add</C> handler tries to build an <C>Expense</C> and add it. <C>Money.parse</C> raises{" "}
              <C>ValueError</C> for text that isn&apos;t a number, and <C>added</C> raises <C>OverBudget</C>. The{" "}
              <C>except OverBudget</C> comes first: below <C>except ValueError</C>, it would never be reached.
            </li>
            <li>
              <C>sorted(..., key=lambda e: e.amount, reverse=True)</C> compares <C>Money</C> with <C>__lt__</C>.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Add Lunch for <C>12.5</C>. Then try an amount of <C>abc</C>, and a Flight for <C>250</C>, which goes over the
            300 limit: each shows its own message, and the list doesn&apos;t change. Add <C>0.10</C> and <C>0.20</C>: the
            Fun total rises by exactly <C>0.30</C>. Remove a row with ×.
          </P>
          <LiveExample src="/live/learn/budget.js" exportName="Budgeting" title="budget.py, compiled and running" />
          <P>
            Those steps, and a few more, were also run in CPython with the same classes. Every line of the page came out
            the same.
          </P>
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={budget.explain} />
          <P>
            <C>budget</C> is one live value. Its wires go to the sorted rows, the category totals and the summary line.
            Inside a row, <C>expense</C> is a frozen dataclass: the row keeps its element as long as its key, the id,
            stays. <C>next_id</C> has no wires at all: only the handler reads it.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "class_change_method", label: "A changing method on state", file: "class_change_method.py", output: changeMethod },
              { id: "class_change_attr", label: "Setting an attribute on state", file: "class_change_attr.py", output: changeAttr },
              { id: "record_assign", label: "Setting a dataclass field", file: "record_assign.py", output: recordAssign },
              { id: "class_in_function", label: "A class inside a function", file: "class_in_function.py", output: inFunction },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>A changing method on state.</Strong> <C>stack.push(x)</C> would change the live value in place. Add
            a method that returns a new stack, <C>pushed</C>, and call <C>set_stack(stack.pushed(x))</C>.
          </li>
          <li>
            <Strong>Setting an attribute on state.</Strong> <C>counter.count += 1</C>, for the same reason. Make a new
            object with the new count.
          </li>
          <li>
            <Strong>Setting a dataclass field.</Strong> Write <C>replace(task, done=True)</C>.
          </li>
          <li>
            <Strong>A class inside a function.</Strong> Classes go at the top of a file, where other files can import
            them too.
          </li>
          <li>
            <Strong>Except in the wrong order.</Strong> Not an error, in Python or in spidder, but a subclass caught after
            its base is never reached.
          </li>
        </List>
        <Callout kind="note" title="Not compiled yet">
          <C>IntEnum</C>, <C>StrEnum</C> and <C>Flag</C>; an error class&apos;s own attributes (<C>except NotFound as e</C>{" "}
          gives the message); <C>__call__</C>, <C>__setitem__</C>, <C>__getattr__</C> and <C>__format__</C>. An object
          with no <C>__repr__</C> prints as <C>&lt;Stack object&gt;</C>, with no address. The{" "}
          <A href="/docs/classes">Classes reference</A> lists the details.
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "`sorted(expenses, key=lambda e: e.amount)` where amount is a Money. What does sorted call?",
              options: [
                { text: "Money.__str__, and sorts the text" },
                { text: "Money.__lt__", correct: true },
                { text: "Nothing: it's a TypeError" },
              ],
              explanation: "As in Python, sorted compares with <, which calls __lt__.",
            },
            {
              question: "A handler does `budget.expenses.append(x)` on state. What happens?",
              options: [
                { text: "The list changes and the page follows" },
                { text: "A compile error: it would change a live value in place", correct: true },
                { text: "It changes, but the page goes stale" },
              ],
              explanation: "spidder never changes a live value in place. Write a method that returns a new budget, and set it.",
            },
            {
              question: "`class OverBudget(ValueError)`. A `try` has `except ValueError:` first and `except OverBudget:` below it. An OverBudget is raised: which runs?",
              options: [
                { text: "except OverBudget" },
                { text: "except ValueError: it's checked first, and OverBudget is a ValueError", correct: true },
              ],
              explanation: "The first matching except wins, as in Python. Put the narrower one first.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>Classes go at the top of a file, with <C>__init__</C>, methods, properties, class methods and one base class.</>,
            <>Dunder methods make your objects work with operators, <C>sorted</C>, <C>str</C>, <C>len</C>, <C>in</C> and <C>for</C>.</>,
            <>Dataclasses may have methods; enums and error classes work as in Python.</>,
            <>An object in state is replaced, never changed: give the class methods that return a new object.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
