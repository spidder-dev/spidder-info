import type { ReactNode } from "react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo } from "@/lib/demos";
import { chapterHref, chapterIndex, type ChapterSlug } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("files");

function Ch({ slug, children }: { slug: ChapterSlug; children: ReactNode }) {
  return <A href={chapterHref(slug)}>{children}</A>;
}

/** The first lines of a compiled module: the header and its imports. */
function importLines(js: string): string {
  return js.split("\n").filter((line) => line.startsWith("//") || line.startsWith("import")).join("\n");
}

export default async function Page() {
  const [ui, row, app, appJs, rowJs, appExplain, uiExplain, ...errors] = await Promise.all([
    readDemo("spidder/learn/tracker/ui.py"),
    readDemo("spidder/learn/tracker/widgets/habit_row.py"),
    readDemo("spidder/learn/tracker/app.py"),
    readDemo("public/live/learn/tracker/app.js"),
    readDemo("public/live/learn/tracker/widgets/habit_row.js"),
    readDemo("public/live/learn/explain/tracker_app.txt"),
    readDemo("public/live/learn/explain/tracker_ui.txt"),
    ...["typo", "wrongprop", "circular", "whole_module"].map((id) => readDemo(`public/live/errors/imports/${id}.txt`)),
  ]);
  const [typo, wrongprop, circular, wholeModule] = errors.map((e) => e.trimEnd());

  return (
    <ChapterLayout
      slug="files"
      learn={[
        "learn what an entry file is, and how spidder finds the files it imports",
        "split the habit tracker into three files with ordinary Python imports",
        "read what a multi-file build writes, and follow a wire from one file into another",
        "see that every call is still checked, even when the component lives in another file",
      ]}
    >
      <Part id="why" kind="concept" title="Why split an app into files">
        <P>
          The habit tracker from <Ch slug="project">the last chapter</Ch> fits in one file, but it is already mixing two
          kinds of code. <C>Panel</C> and <C>Streak</C> know nothing about habits: you could use them in any app.{" "}
          <C>HabitRow</C> and <C>Habits</C> are this app and nothing else.
        </P>
        <P>
          Real apps keep those apart. General pieces go into a file of their own, so other screens and other apps can use
          them. That file is a component library, and a library is, by definition, a separate file.
        </P>
        <P>
          In spidder you split an app the way you split any Python program: move code into another <C>.py</C> file and{" "}
          <C>import</C> it. There is nothing new to learn about the syntax. What is worth learning is what the compiler
          does with it.
        </P>
        <Definition term="Entry file">
          The file you give to <C>spidder</C>. The compiler reads it, follows its imports to the other files of your
          app, and compiles them all together. You never list the other files yourself.
        </Definition>
      </Part>

      <Part id="imports" kind="concept" title="Imports are plain Python">
        <P>An import is the line you would write anyway:</P>
        <CodeBlock
          lang="python"
          code={`from ui import Panel                    # ui.py
from widgets.habit_row import HabitRow  # widgets/habit_row.py`}
        />
        <P>
          Because it is ordinary Python, the same file still runs under <C>python</C>, type-checks in your editor, and
          autocompletes. spidder finds files the way Python finds modules, starting from the{" "}
          <Strong>entry file&apos;s folder</Strong>:
        </P>
        <Table
          head={["Import line", "File it reads"]}
          rows={[
            [<C key="a">from ui import Badge</C>, <><C key="b">ui.py</C>, beside the entry file</>],
            [<C key="a">from widgets.stat import Stat</C>, <C key="b">widgets/stat.py</C>],
            [<C key="a">from .ui import Badge</C>, <><C key="b">ui.py</C>, beside the file that has this line</>],
            [<C key="a">from ..ui import Badge</C>, <><C key="b">ui.py</C>, one folder up from that file</>],
            [<C key="a">from ui import Badge as Label</C>, <>the same component, called <C key="b">Label</C> in this file</>],
          ]}
        />
        <P>
          A module that isn&apos;t a file in your project, such as <C>typing</C> or <C>spidder</C> itself, isn&apos;t
          yours, so the compiler leaves it alone. That is why <C>from typing import Callable</C> keeps working.
        </P>
        <Callout kind="note" title="Constants and helpers cross files too">
          Constants and helper functions import the same way as components:{" "}
          <C>from lib.money import money, TAX</C>. A file may then hold only helpers, though the file you compile still
          needs a component to mount. The <A href={chapterHref("python")}>Everyday Python</A> chapter shows how.
        </Callout>
      </Part>

      <Part id="packages" kind="concept" title="A folder as a package">
        <P>
          As a library grows, its files go in a folder. Give the folder an <C>__init__.py</C> that imports what the
          others use, and they can import from the folder by name, as from any Python package:
        </P>
        <CodeBlock
          lang="python"
          code={`# widgets/__init__.py
from widgets.badge import Badge
from widgets.stat import Stat


# app.py
from widgets import Badge, Stat`}
        />
        <List>
          <li>
            <C>from widgets import Badge</C> reads <C>widgets/__init__.py</C>, and that file finds <C>Badge</C> in{" "}
            <C>widgets/badge.py</C>. The call is checked against <C>Badge</C>&apos;s real parameters, and a release
            bundle ships it once, however many files pass it along.
          </li>
          <li>
            A folder&apos;s <C>__init__.py</C> comes before a <C>widgets.py</C> beside it, as in Python.
          </li>
          <li>
            An <C>__init__.py</C> may hold only imports, or nothing at all. Only the entry file needs a component.
          </li>
          <li>
            spidder imports names, not whole modules: <C>import widgets</C>, <C>from widgets import badge</C> (a file)
            and <C>from . import badge</C> are errors that name the import to write instead.
          </li>
        </List>
        <P>Packages need spidder 0.19.0 or later.</P>
      </Part>

      <Part id="build" kind="build" title="Split the habit tracker">
        <P>
          You will move the tracker into three files. Create a new folder for it and lay it out like this:
        </P>
        <CodeBlock
          lang="bash"
          title="habits/"
          code={`app.py               # the entry file: the app itself
ui.py                # general pieces: Panel, Streak
widgets/
  habit_row.py       # one habit`}
        />
        <Step n={1} title="Move the general pieces into ui.py">
          <P>
            <C>Panel</C> and <C>Streak</C> move unchanged. The file imports only what those two components use.
          </P>
          <CodeBlock lang="python" title="ui.py" code={ui} />
        </Step>
        <Step n={2} title="Give the row its own file">
          <CodeBlock lang="python" title="widgets/habit_row.py" code={row} />
          <P>
            Look at <C>from ui import Streak</C>. This file is in <C>widgets/</C>, but <C>ui</C> is found from the{" "}
            <Strong>entry file&apos;s</Strong> folder, the way Python finds modules when you run <C>python app.py</C>. So
            it means the <C>ui.py</C> beside <C>app.py</C>, not a <C>widgets/ui.py</C>.
          </P>
        </Step>
        <Step n={3} title="Import both into the app">
          <CodeBlock lang="python" title="app.py" code={app} />
          <P>
            <C>Habits</C> itself is word for word what you wrote in the project chapter. Only the top of the file changed.
          </P>
        </Step>
        <Step n={4} title="Run it">
          <CodeBlock lang="bash" title="Terminal" code={`spidder dev app.py\n# open http://127.0.0.1:8000/`} />
          <P>
            Give the dev server the entry file only. It serves every file of the app and reloads when you save{" "}
            <Strong>any</Strong> of them: change a colour in <C>ui.py</C> and the page updates.
          </P>
          <LiveExample src="/live/learn/tracker/app.js" exportName="Habits" title="app.py and its two imports, compiled and running" />
          <P>
            It behaves exactly like the one-file version, with the same writes per click. Mark a habit done and count
            them: splitting the code into files changed nothing about what the page does.
          </P>
        </Step>
        <Step n={5} title="See what the build wrote">
          <CodeBlock
            lang="bash"
            title="Terminal"
            code={`$ spidder app.py
compiled app.py -> dist/app.js (with 2 imported files)

$ find dist -type f
dist/app.js
dist/runtime.js
dist/ui.js
dist/widgets/habit_row.js`}
          />
          <P>
            One JavaScript module per Python file, in the same folders, plus the shared runtime. Each module imports the
            others for real, so your browser&apos;s developer tools show each file separately. The top of{" "}
            <C>app.js</C>:
          </P>
          <CodeBlock lang="javascript" title="dist/app.js" code={importLines(appJs)} />
          <P>
            And of <C>widgets/habit_row.js</C>, one folder down, which reaches back up for the runtime and <C>ui.js</C>:
          </P>
          <CodeBlock lang="javascript" title="dist/widgets/habit_row.js" code={importLines(rowJs)} />
        </Step>
      </Part>

      <Part id="wires" kind="concept" title="Wires cross files">
        <P>
          Ask the compiler about the entry file. The report is the same one you read in the project chapter:
        </P>
        <WireMap explain={appExplain.trimEnd()} />
        <P>
          Look at <C>habits</C>: its first wire is <C>prop &apos;subtitle&apos; of Panel</C>. <C>Panel</C> is in another
          file, and the wire goes there anyway. A prop wire carries a change into the child component, where it
          continues as that component&apos;s own wires (<Ch slug="wires">chapter {chapterIndex("wires") + 1}</Ch>). Which file the child lives in
          makes no difference.
        </P>
        <P>
          To see where it lands, explain <C>ui.py</C>. It has no imports of its own, so it can be explained by itself:
        </P>
        <WireMap explain={uiExplain.trimEnd()} />
        <P>
          <C>subtitle</C> writes one text node in <C>&lt;p&gt;</C>. So when you mark a habit done, one of <C>habits</C>&apos;s
          wires travels from <C>app.py</C>, through the prop, to one text node built by <C>ui.py</C>. No component in
          either file runs again.
        </P>
        <Callout kind="warning" title="Explain and compile through the entry file">
          <C>spidder explain widgets/habit_row.py</C> fails. Imports are found from the folder of the file you give
            the compiler, so from <C>widgets/</C> the line <C>from ui import Streak</C> finds nothing. Run commands on{" "}
          <C>app.py</C>; files that import nothing, like <C>ui.py</C>, also work on their own.
        </Callout>
      </Part>

      <Part id="checked" kind="concept" title="Every call is still checked">
        <P>
          In <Ch slug="props">chapter {chapterIndex("props") + 1}</Ch> the compiler checked each component call against its signature: unknown
          props, missing props, wrong types, callbacks that take the wrong number of arguments. That only works if the
          compiler knows the signature, and now the signature can be in another file.
        </P>
        <P>
          So the compiler compiles <Strong>dependencies first</Strong>. It reads <C>ui.py</C> before{" "}
          <C>widgets/habit_row.py</C>, and that before <C>app.py</C>. Each file is then checked against the real
          signatures of what it imports. Nothing is checked less carefully because it lives in another file.
        </P>
        <P>These are the compiler&apos;s real messages for the mistakes you are most likely to make:</P>
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "typo", label: "A misspelled import", file: "app.py", output: typo },
              { id: "wrongprop", label: "A wrong prop, across files", file: "app.py", output: wrongprop },
              { id: "circular", label: "Two files importing each other", file: "app.py", output: circular },
              { id: "whole_module", label: "Importing a whole module", file: "app.py", output: wholeModule },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>A misspelled import</Strong> is caught at the import line, and the message lists what the file does
            define.
          </li>
          <li>
            <Strong>A wrong prop</Strong> is caught at the call in <C>app.py</C>, checked against <C>Badge</C>&apos;s real
            parameters in <C>ui.py</C>.
          </li>
          <li>
            <Strong>Circular imports</Strong> are reported with the whole chain. Components in one file can use each
            other freely; two files can&apos;t import from each other. Move what they share into a third file.
          </li>
          <li>
            <Strong>Importing a whole module</Strong>, <C>import widgets</C> and then <C>widgets.Badge(...)</C>, is
            rejected at the import line. spidder imports names, so import the ones the file uses:{" "}
            <C>from widgets import Badge</C>.
          </li>
        </List>
        <Callout kind="note" title="Two more rules">
          Imports stay inside the entry file&apos;s folder: <C>from ..ui import X</C> that reaches above it isn&apos;t
          followed. And a name means one thing per file: a component you define can&apos;t share a name with one you
          import. Rename one, or import it <C>as</C> something else.
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "You run `spidder app.py`. `app.py` imports `ui.py`, which imports nothing. What do you pass to the compiler?",
              options: [
                { text: "`app.py` and `ui.py`, in that order" },
                { text: "Only `app.py`: the compiler follows its imports", correct: true },
                { text: "Only `ui.py`, because it has to be compiled first" },
              ],
              explanation: "`app.py` is the entry file. The compiler finds `ui.py` from its import line, compiles it first, and checks `app.py` against it.",
            },
            {
              question: "`widgets/habit_row.py` says `from ui import Streak`. Which file is that?",
              options: [
                { text: "`widgets/ui.py`" },
                { text: "`ui.py` beside the entry file", correct: true },
                { text: "Whichever `ui.py` the compiler finds first" },
              ],
              explanation: "Absolute imports are found from the entry file's folder, as in Python. For the file beside the importing one, write `from .ui import Streak`.",
            },
            {
              question: "`ui.py` defines `TONES = [\"red\", \"green\"]` beside its components. Can `app.py` import it?",
              options: [
                { text: "Yes: constants and helpers import like components", correct: true },
                { text: "No: only components can cross files" },
                { text: "Only if `ui.py` has no components" },
              ],
              explanation: "A constant becomes a JavaScript `const` and is imported with a plain `from ui import TONES`, like a component.",
            },
            {
              question: "`Habits` in `app.py` passes a changing `subtitle` to `Panel` from `ui.py`. When it changes, what runs?",
              options: [
                { text: "`Panel`, because its prop changed" },
                { text: "Both components, because they are in different files" },
                { text: "Nothing re-runs: the prop's wire writes one text node inside Panel", correct: true },
              ],
              explanation: "Wires cross component and file boundaries the same way. A prop wire continues as the child's own wire, here the text in `<p>`.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              Split an app with ordinary Python imports. Give <C>spidder</C> the <Strong>entry file</Strong>; it follows the
              imports itself.
            </>,
            <>Files are found from the entry file&apos;s folder, as Python finds modules. Relative imports start from the importing file.</>,
            <>Components, constants and helpers import across files, and a folder with an <C>__init__.py</C> is a package.</>,
            <>A development build writes one module per file, with real imports. Wires and checks cross files unchanged.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
