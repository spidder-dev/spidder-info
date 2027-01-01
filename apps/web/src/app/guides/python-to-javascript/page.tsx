import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, P, Strong, Table } from "@/components/docs/prose";
import { Flow } from "@/components/guides/Flow";
import { GuideLayout, Part, Questions, guideMetadata } from "@/components/guides/GuideLayout";
import { readDemo } from "@/lib/demos";
import { brythonSize, inWords, micropythonSize, pyodideSize, transcryptSize } from "@/lib/python-in-browsers";
import { site } from "@/lib/site";

export const metadata = guideMetadata("python-to-javascript");

const Size = ({ children }: { children: string }) => <span className="font-semibold whitespace-nowrap text-silk tabular-nums">{children}</span>;

export default async function PythonToJavascriptGuide() {
  const [counter, compiled, words, numpy, counterBytes] = await Promise.all([
    readDemo("spidder/guides/counter/app.py"),
    readDemo("public/live/guides/counter.js"),
    readDemo("spidder/guides/words/app.py"),
    readDemo("public/live/guides/numpy.txt"),
    readDemo("public/live/guides/counter-size.txt"),
  ]);
  const size = inWords(Number(counterBytes));

  return (
    <GuideLayout
      slug="python-to-javascript"
      answer={
        <>
          Browsers run JavaScript, not Python. You can compile your Python to JavaScript before you ship it, translate it in the browser, or
          send Python itself to the browser. What your visitors have to download goes from {size} to {pyodideSize}.
        </>
      }
    >
      <Part id="what-it-looks-like" title="What it looks like">
        <P>A counter in Python, and the JavaScript spidder makes from it:</P>
        <CodeBlock lang="python" title="app.py" code={counter} />
        <CodeBlock lang="javascript" title="app.js, written by spidder" code={compiled} />
      </Part>

      <Part id="three-ways" title="Three ways to do it">
        <Flow
          stops={[
            { where: "Before you ship", what: "Compile it", note: "The browser gets JavaScript. The smallest download.", main: true },
            { where: "In the browser", what: "Translate it there", note: "No build step: write Python inside an HTML page." },
            { where: "In the browser", what: "Run Python itself", note: "Real Python, with NumPy and pandas. The biggest download." },
          ]}
        />
        <Table
          head={["Tool", "How", "First download", "Choose it for"]}
          rows={[
            [<Strong key="a">spidder</Strong>, "Compiles", <Size key="s">{size}</Size>, "Web apps and pages, written in Python from the first line to the last."],
            [<Strong key="a">Transcrypt</Strong>, "Compiles", <Size key="s">{transcryptSize}</Size>, "Python code that works with JavaScript libraries directly."],
            [<Strong key="a">Brython</Strong>, "Translates in the browser", <Size key="s">{brythonSize}</Size>, "Python inside an HTML page, without a build step."],
            [<Strong key="a">PyScript with MicroPython</Strong>, "Runs a small Python", <Size key="s">{micropythonSize}</Size>, "Real Python without the big packages."],
            [<Strong key="a">Pyodide, also in PyScript</Strong>, "Runs Python itself", <Size key="s">{pyodideSize}</Size>, "NumPy, pandas and other scientific packages in the browser."],
          ]}
        />
        <P className="!text-[13.5px]">
          The first download is what the browser needs before your code can run, compressed. For spidder and Transcrypt it is a whole counter; the
          others add your code to it. spidder&apos;s is measured with each release, now {site.version}. The others were measured on 1 January 2027
          from their own files: Transcrypt 3.9.5, Brython 3.15.1, PyScript 0.7.31 with MicroPython 1.29, and Pyodide 314.0.8.
        </P>
      </Part>

      <Part id="still-python" title="Is it still Python?">
        <P>
          Python and JavaScript often give different answers to the same question. Compiled with spidder, your code gives Python&apos;s:
        </P>
        <Table
          head={["You write", "Python, and spidder", "The same in JavaScript"]}
          rows={[
            [<C key="a">-7 % 3</C>, <C key="b">2</C>, <C key="c">-1</C>],
            [<C key="a">round(2.5)</C>, <C key="b">2</C>, <C key="c">3</C>],
            [<C key="a">sorted([10, 9, 1])</C>, <C key="b">[1, 9, 10]</C>, <C key="c">[1, 10, 9]</C>],
            [<C key="a">[1, 2] == [1, 2]</C>, <C key="b">True</C>, <C key="c">false</C>],
            [<><C key="a">if []:</C> runs?</>, "No", "Yes"],
          ]}
        />
        <P>So you can count the words in a text the way you would in any Python file. Type in the box:</P>
        <LiveExample src="/live/guides/words.js" exportName="WordCounter" title="Word counter" showWrites={false} />
        <CodeBlock lang="python" title="app.py" code={words} />
      </Part>

      <Part id="limits" title="What spidder can't compile">
        <P>
          spidder compiles the part of Python that makes sense in a browser. Packages such as NumPy are not in it. spidder tells you
          before you ship, and points at the line:
        </P>
        <CodeBlock lang="text" title="spidder check app.py" code={numpy.trimEnd()} numbers={false} />
        <P>
          <A href="/docs/expressions">Supported Python</A> has the whole list. If you need NumPy on the page itself, choose Pyodide. If you can
          keep it on a server, <A href="/guides/fastapi-frontend">put it behind FastAPI</A>.
        </P>
      </Part>

      <Part id="questions" title="Questions">
        <Questions
          items={[
            ["Do I need to know JavaScript?", "No. You write, test and read errors in Python."],
            ["Do I need Node or npm?", <>No. <C key="c">{site.install}</C> has everything in it.</>],
            ["Can I still use a JavaScript library?", <>Yes. <A key="a" href="/docs/javascript">Calling JavaScript</A> shows how.</>],
            ["Where can I put the result?", <>Anywhere that serves files, such as <A key="a" href="/guides/github-pages">GitHub Pages</A>.</>],
          ]}
        />
      </Part>

      <Part id="next" title="Go further">
        <P>
          <A href="/docs/how-it-works">How it works</A> follows the counter through the compiler, one step at a time.{" "}
          <A href="/docs/quick-start">Quick start</A> gets your first app running.
        </P>
      </Part>
    </GuideLayout>
  );
}
