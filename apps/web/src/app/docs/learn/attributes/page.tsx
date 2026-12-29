import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo, readError, readLearnDemo } from "@/lib/demos";
import { attributes } from "@/lib/compiler";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("attributes");

export default async function Page() {
  const [attrs, unknownAttr, warning] = await Promise.all([
    readLearnDemo("attrs"),
    readError("unknown_attr"),
    readDemo("public/live/learn/build/warning.txt"),
  ]);

  return (
    <ChapterLayout
      slug="attributes"
      learn={[
        "make a class or any other attribute follow state, with the same expressions you already know",
        "learn how None, False and True turn into attributes, and why that suits buttons and checkboxes",
        "learn which attributes exist, and the one rule Tailwind needs from you",
        "build a checklist that strikes through finished steps and disables a button when there's nothing to clear",
      ]}
    >
      <Part id="wires" kind="concept" title="Attributes can be live too">
        <P>
          Text is not the only thing that changes on a page. A finished task gets a strikethrough, a button greys out, a
          link points somewhere new. These are <Strong>attributes</Strong>: the extra settings on an element, like its{" "}
          <C>class</C>, <C>href</C> or <C>disabled</C>.
        </P>
        <P>
          In spidder you set them as keyword arguments, and every one of them takes any expression, live or not:
        </P>
        <CodeBlock
          lang="python"
          code={`span(t["text"], className="line-through" if t["done"] else "")
a("Profile", href=f"/users/{user['id']}")
button("Save", disabled=busy, aria_label=None if busy else "Save now")`}
        />
        <Definition term="Attribute wire">
          A wire whose target is one attribute of one element. The compiler makes one whenever an attribute&apos;s
          expression reads a live value. When that value changes, the attribute is written, and nothing else about the
          element is touched.
        </Definition>
        <P>
          An attribute whose value is a constant, like <C>className=&quot;rounded-lg border&quot;</C>, gets no wire: it
          is set once when the element is built. In <C>spidder explain</C>, attribute wires appear as{" "}
          <Strong>&quot;class of &lt;span&gt;&quot;</Strong> or <Strong>&quot;`disabled` of &lt;button&gt;&quot;</Strong>.
        </P>
        <Callout kind="note" title="className, not class">
          <C>class</C> is a Python keyword, so the argument is <C>className</C>. It sets the element&apos;s{" "}
          <C>class</C> attribute.
        </Callout>
      </Part>

      <Part id="values" kind="concept" title="How Python values become attributes">
        <P>An attribute in HTML is either there with some text, or not there at all. spidder maps Python values like this:</P>
        <Table
          head={["The expression gives", "The attribute", "Example"]}
          rows={[
            [<><C key="n">None</C> or <C key="f">False</C></>, "is left off the element", <C key="e">aria_label=None</C>],
            [<C key="t">True</C>, "is set, empty", <C key="d">disabled=True</C>],
            ["anything else", "is set to it, as Python would print it", <C key="h">href=f&quot;/users/{"{7}"}&quot;</C>],
          ]}
        />
        <P>
          That suits HTML&apos;s <Strong>boolean attributes</Strong>, such as <C>disabled</C> and <C>checked</C>, which
          mean &quot;on&quot; when present and &quot;off&quot; when absent. So <C>disabled=busy</C> is all you write: the
          button is disabled exactly while <C>busy</C> is true.
        </P>
        <H3>Writes are skipped when nothing changed</H3>
        <P>
          Before writing an attribute, the runtime compares the new value with what the element already has, and skips the
          write if they match. A thousand rows can all re-check their class when a shared value changes, and only the rows
          whose class really changed are written.
        </P>
        <H3>
          <C>checked</C> and <C>value</C> keep following state
        </H3>
        <P>
          Browsers stop paying attention to the <C>checked</C> and <C>value</C> attributes once a person has clicked or
          typed in a form control. So spidder writes these two as the element&apos;s live properties instead, and{" "}
          <C>checked=agreed</C> keeps matching <C>agreed</C> no matter what the user has done.
        </P>
        <CodeBlock
          lang="python"
          code={`input(type="checkbox", checked=agreed)
input(type="text", value=name)`}
        />
        <Callout kind="note" title="Reading what was typed">
          These show state in a form control. Reading back what someone types, the other direction, is the subject of the
          next chapter: <A href={chapterHref("forms")}>chapter {chapterIndex("forms") + 1}</A>.
        </Callout>
      </Part>

      <Part id="names" kind="concept" title="Which attributes exist">
        <P>These are the attribute names spidder accepts:</P>
        <div className="my-4 flex flex-wrap gap-1.5">
          {attributes.map((a) => (
            <C key={a}>{a}</C>
          ))}
        </div>
        <List>
          <li>
            <C>for_</C> becomes <C>for</C>, because <C>for</C> is a Python keyword. It ties a <C>label</C> to an input.
          </li>
          <li>
            <C>aria_label</C> becomes <C>aria-label</C>, because Python names can&apos;t contain a dash. Screen readers read
            it aloud. Any name starting with <C>aria_</C> or <C>data_</C> works the same way: <C>aria_checked</C>{" "}
            becomes <C>aria-checked</C>, and <C>data_id</C> becomes <C>data-id</C>.
          </li>
          <li>
            Any other name is a compile error, so a typo can&apos;t silently do nothing:
          </li>
        </List>
        <div className="my-6">
          <ErrorTerminal errors={[{ id: "unknown_attr", label: "An unknown attribute", file: "unknown_attr.py", output: unknownAttr }]} />
        </div>
      </Part>

      <Part id="tailwind" kind="concept" title="Tailwind needs whole class names">
        <P>
          The examples use Tailwind CSS, where each class does one small thing: <C>text-zinc-500</C> sets a colour,{" "}
          <C>line-through</C> strikes text through. Tailwind only generates the CSS for classes it finds, and it finds them
          by reading your source files for <Strong>complete</Strong> class names.
        </P>
        <P>That means a class name built in pieces is never found, and never styled:</P>
        <CodeBlock
          lang="python"
          code={`# Tailwind never sees "bg-green-100" or "bg-amber-100" in this file
span(label, className=f"bg-{tone}-100")

# Both whole names are written out, so Tailwind generates both
span(label, className="bg-green-100" if ok else "bg-amber-100")`}
        />
        <P>
          spidder compiles both forms. The first one just has no CSS behind it in a real build. Choose between whole
          names, as in the second line.
        </P>
        <P>
          It is easy to miss, because the dev server runs Tailwind in the browser, where it styles whatever it sees on the
          page, pieces or not. The first form looks fine while you work and loses its colour once you ship. When you build the
          site, <C>spidder build</C> points at the line:
        </P>
        <CodeBlock lang="bash" title="Terminal" code={`$ spidder build status.py\n${warning.trimEnd()}`} />
      </Part>

      <Part id="style" kind="concept" title="No classes? Give it a style dict">
        <P>
          You don&apos;t have to use Tailwind. <C>style=</C> takes a Python dict, with CSS&apos;s own names. Write{" "}
          <C>_</C> where CSS has <C>-</C>, and a plain number for pixels:
        </P>
        <CodeBlock
          lang="python"
          code={`STEP = {"padding": 12, "border_radius": 8}

span(label, style={**STEP, "color": "seagreen" if ok else "crimson"})`}
        />
        <P>
          It is an attribute like the others, so it is live when it reads a live value: when <C>ok</C> changes, this one{" "}
          <C>style</C> is written. Misspell a name and <C>spidder check</C> says which one was meant. Both are new in
          0.24.9. <A href="/docs/styling-without-tailwind">Styling without Tailwind</A> has the rest, and what a style
          can&apos;t do.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a checklist">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="attrs.py" code={attrs.python} />
          <List>
            <li>
              Each step&apos;s text switches between two whole class strings: struck through when done, plain when not.
            </li>
            <li>
              Each row&apos;s button has an <C>aria_label</C> that says what it will do, for screen readers.
            </li>
            <li>
              &quot;Clear finished&quot; uses <C>disabled=not [s for s in steps if s[&quot;done&quot;]]</C>. The
              comprehension lists the finished steps. If there are none, it is an empty list, which is false, so{" "}
              <C>not</C> makes it true and the button is disabled.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <CodeBlock lang="bash" title="Terminal" code={`spidder dev attrs.py`} />
        </Step>
        <Step n={3} title="Try it">
          <LiveExample src="/live/learn/attrs.js" exportName="Checklist" title="attrs.py, compiled and running" />
          <P>
            Mark the first step &quot;undo&quot;: nothing is finished any more, so &quot;Clear finished&quot; greys out.
            Mark two steps done and press it: those rows are removed, and the button is disabled again.
          </P>
        </Step>
        <Step n={4} title="Read its wires">
          <WireMap explain={attrs.explain} />
          <P>
            <C>steps</C> decides which rows exist and whether the button is disabled. Each row&apos;s item <C>s</C> has
            four wires in its row: the text&apos;s class, the text itself, the button&apos;s <C>aria-label</C>, and the
            button&apos;s text. No component re-runs to restyle anything: each attribute is written on its own.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <List>
          <li>
            <Strong>Writing <C>class=</C>.</Strong> It is a Python keyword. Use <C>className=</C>.
          </li>
          <li>
            <Strong>An attribute spidder doesn&apos;t know</Strong>, such as <C>tooltip=</C>, is a compile error. Check the
            list above.
          </li>
          <li>
            <Strong>Building Tailwind classes from pieces.</Strong> It compiles and even looks right in{" "}
            <C>spidder dev</C>, then has no style in the built site. Write each whole class name, and read{" "}
            <C>spidder build</C>&apos;s warnings.
          </li>
          <li>
            <Strong>Writing <C>disabled=&quot;false&quot;</C>.</Strong> That is a non-empty string, so the attribute is
            set and the button is disabled. Pass <C>False</C>, or an expression that gives a bool.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "What does `button(\"Go\", disabled=False)` produce?",
              options: [
                { text: 'A button with `disabled="False"`, so it is disabled' },
                { text: "A button with no `disabled` attribute, so it works", correct: true },
                { text: "A compile error" },
              ],
              explanation: "`False` and `None` leave the attribute off. `True` sets it, empty.",
            },
            {
              question: "Why won't `className=f\"text-{colour}-500\"` be styled by Tailwind?",
              options: [
                { text: "spidder doesn't allow f-strings in className" },
                { text: "Tailwind finds classes by reading whole names in your files, and this one is never written whole", correct: true },
                { text: "Because className can't be live" },
              ],
              explanation: "spidder compiles it, but Tailwind never generates CSS for a name it can't find. Choose between whole names.",
            },
            {
              question: "A row's class depends on a shared value, and that value changes. Which rows get a class write?",
              options: [
                { text: "Every row" },
                { text: "Only rows whose class actually comes out different", correct: true },
                { text: "None: classes are set once" },
              ],
              explanation: "Each row re-checks its class, but the runtime skips the write when the new value equals the current one.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>className</C> and every attribute take any expression. A live one gets an <Strong>attribute wire</Strong>;
              a constant is set once.
            </>,
            <>
              <C>None</C> and <C>False</C> leave an attribute off; <C>True</C> sets it empty, which is what <C>disabled</C>{" "}
              and <C>checked</C> need.
            </>,
            <>Attribute writes are skipped when the value hasn&apos;t changed.</>,
            <>
              Only the listed attribute names exist; <C>for_</C> and <C>aria_label</C> become <C>for</C> and{" "}
              <C>aria-label</C>.
            </>,
            <>For Tailwind, choose between whole class names. Never build one from pieces.</>,
            <>
              Without Tailwind, <C>style=</C> takes a dict: <C>{'style={"color": "red", "padding": 16}'}</C>.
            </>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
