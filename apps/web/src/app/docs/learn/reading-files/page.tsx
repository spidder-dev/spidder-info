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

export const metadata = chapterMetadata("reading-files");

const SAMPLES = [
  { file: "expenses.csv", what: "UTF-8, as most programs save text. Line 6 has a word for an amount, and line 8 one cell too many." },
  { file: "expenses-spreadsheet.csv", what: "The same rows as a spreadsheet program saves them: a byte-order mark first, and Windows line endings." },
  { file: "expenses-latin1.csv", what: "The same rows in Latin-1, an older encoding. The é in Café is one byte that UTF-8 can't read." },
];

export default async function Page() {
  const [importer, oneName, encoding, fileValue] = await Promise.all([
    readLearnDemo("importer"),
    readError("read_text_one_name"),
    readError("read_text_encoding"),
    readError("file_value"),
  ]);

  return (
    <ChapterLayout
      slug="reading-files"
      learn={[
        "read a picked file's text in the browser with read_text, without sending it anywhere",
        "know what an encoding is, and why a spreadsheet's CSV starts with a character you can't see",
        "turn the text into rows with plain Python, and report bad lines by number",
        "show reading, a decoding error and the result, each in its place",
      ]}
    >
      <Part id="problem" kind="concept" title="A file the person already has">
        <P>
          In <A href={chapterHref("uploads")}>Files and uploads</A>, a picked file went to a server. Often there is no
          need: someone wants to import their bank&apos;s export, check a CSV before sending it, or load notes they saved
          earlier. The file is already on their computer, and the browser can read it there.
        </P>
        <P>
          <C>read_text</C> does that. It works like <A href={chapterHref("fetching")}>fetch</A>: you write it once in the
          component&apos;s body, and it gives three values that stay up to date.
        </P>
        <CodeBlock
          lang="python"
          code={`files, set_files = state([])
picked = files[0] if files else None

text, reading, error = read_text(picked)`}
        />
        <Table
          head={["Name", "Holds"]}
          rows={[
            [<C key="a">text</C>, <>the file&apos;s contents, a <C key="b">str</C>. <C key="c">None</C> while it reads, when no file is picked, and when the file can&apos;t be read.</>],
            [<C key="a">reading</C>, <><C key="b">True</C> from the moment a file is picked until its text is ready</>],
            [<C key="a">error</C>, <>a sentence saying why the file couldn&apos;t be read, or <C key="b">None</C></>],
          ]}
        />
        <P>
          Pick another file and <C>read_text</C> reads that one: <C>text</C> goes back to <C>None</C>, then holds the new
          file&apos;s contents. If the first file was still being read, its text is thrown away when it arrives, so you
          never see one file&apos;s name over another&apos;s contents. Pass <C>None</C>, as here when nothing is picked,
          and all three are empty.
        </P>
        <Callout kind="note" title="Nothing is uploaded">
          The file is read by the browser, on the person&apos;s computer, and sent nowhere. That makes{" "}
          <C>read_text</C> a good fit for private data, and it works in an app with no server at all.
        </Callout>
        <H3>It is a wire, not a call</H3>
        <P>
          You don&apos;t call <C>read_text</C> when you want the text, from a button&apos;s handler say. Reading takes
          time, so, like <C>fetch</C>, it belongs in the body, where spidder can wire it to <C>picked</C> and start a read
          each time that changes. Everything worked out from <C>text</C> then follows: when the text arrives, each value
          and element that reads it is brought up to date.
        </P>
      </Part>

      <Part id="encodings" kind="concept" title="Bytes, text and encodings">
        <P>
          A file holds bytes, numbers from 0 to 255. Text is characters. An <Strong>encoding</Strong> is the rule that
          turns one into the other, and the file doesn&apos;t say which rule it was written with. The program reading it
          has to know.
        </P>
        <Definition term="Encoding">
          The rule that turns characters into bytes and back. In UTF-8, the encoding almost every program uses today,{" "}
          <C>a</C> is one byte and <C>é</C> is two. In Latin-1, an older one, <C>é</C> is a single byte, 233.
        </Definition>
        <P>
          <C>read_text</C> reads UTF-8 unless you say otherwise, as Python&apos;s <C>open()</C> does on Linux and macOS.
          Bytes that aren&apos;t valid UTF-8 make an <C>error</C>, not garbled text: the same rule as Python, where they
          raise <C>UnicodeDecodeError</C>. A wrong encoding shows up straight away, not three steps later as a{" "}
          <C>Ã©</C> in someone&apos;s name.
        </P>
        <CodeBlock
          lang="python"
          code={`text, reading, error = read_text(picked)                        # UTF-8
text, reading, error = read_text(picked, encoding="utf-8-sig")  # UTF-8, without the mark spreadsheets add
text, reading, error = read_text(picked, encoding="latin-1")    # older Western European files
text, reading, error = read_text(picked, encoding="utf-16")     # some Windows exports`}
        />
        <P>
          The names are Python&apos;s, so code you wrote for <C>open(path, encoding=...)</C> carries over. One difference:
          browsers read <C>&quot;latin-1&quot;</C> as Windows-1252, which puts characters such as <C>€</C> and curly quotes
          in bytes 128 to 159, where Latin-1 has control codes. For a file saved by a Windows program that is
          usually what you want.
        </P>
        <H3>The character you can&apos;t see</H3>
        <P>
          Spreadsheet programs often start a UTF-8 file with three bytes, <C>EF BB BF</C>: a{" "}
          <Strong>byte-order mark</Strong>, which says &quot;this is UTF-8&quot;. Read as UTF-8, they become one
          character, <C>&quot;\ufeff&quot;</C>, glued to the front of the first column&apos;s name. It is invisible when
          printed, but it is there:
        </P>
        <CodeBlock
          lang="python"
          code={`>>> header = open("expenses-spreadsheet.csv", encoding="utf-8").readline()
>>> first = header.split(",")[0]
>>> first == "date", len(first)
(False, 5)
>>> first.strip() == "date"
False`}
        />
        <P>
          <C>strip()</C> doesn&apos;t remove it, since it isn&apos;t whitespace, so <C>row[&quot;date&quot;]</C> raises a{" "}
          <C>KeyError</C> on a column you can see on screen. The <C>&quot;utf-8-sig&quot;</C> encoding reads UTF-8 and
          drops the mark if the file starts with one, so it reads both kinds of file. Plain <C>&quot;utf-8&quot;</C>{" "}
          keeps it, as Python&apos;s does.
        </P>
        <Callout kind="tip" title="For CSVs, use utf-8-sig">
          You can&apos;t know which program saved a CSV. <C>encoding=&quot;utf-8-sig&quot;</C> reads files with and
          without the mark, so it is the safe choice.
        </Callout>
      </Part>

      <Part id="parsing" kind="concept" title="From text to rows">
        <P>
          <C>text</C> is a string, so the rest is plain Python, in a helper. This one splits the text into lines, takes
          the column names from the first, and makes a dict for each line after it. A line it can&apos;t use doesn&apos;t
          stop the import: it goes in a list of problems, with its line number, so the person can fix their file.
        </P>
        <CodeBlock
          lang="python"
          code={`def parse(text):
    lines = text.splitlines()
    columns = [name.strip().lower() for name in lines[0].split(",")]
    ...
    for number, line in enumerate(lines[1:], 2):
        cells = [cell.strip() for cell in line.split(",")]
        if len(cells) != len(columns):
            problems.append(f"Line {number}: {len(cells)} cells, but {len(columns)} columns")
            continue
        row = dict(zip(columns, cells))
        try:
            row["amount"] = float(row["amount"])
        except ValueError:
            problems.append(f"Line {number}: “{row['amount']}” isn't a number")
            continue
        rows.append(row)`}
        />
        <List>
          <li>
            <C>splitlines()</C> splits on <C>\n</C>, <C>\r\n</C> and <C>\r</C>, so a file saved on Windows reads like any
            other. <C>split(&quot;\n&quot;)</C> would leave a <C>\r</C> on the end of every line.
          </li>
          <li>
            <C>enumerate(lines[1:], 2)</C> counts from 2, because the header is line 1. The numbers in the problems are
            the ones a text editor shows.
          </li>
          <li>
            <C>float(&quot;thirty&quot;)</C> raises <C>ValueError</C> in spidder as in Python, and the <C>try</C> catches
            it.
          </li>
        </List>
        <Callout kind="warning" title="Commas inside a cell">
          Splitting on commas is right for simple files like these. A real CSV can quote a cell that has a comma in it,{" "}
          <C>&quot;Smith, Ada&quot;</C>, and splitting would cut it in two. Python&apos;s <C>csv</C> module isn&apos;t
          compiled yet, so for files like that, write a small parser that walks the line a character at a time, or
          read the file on a server.
        </Callout>
      </Part>

      <Part id="build" kind="build" title="Build a CSV importer">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="importer.py" code={importer.python} />
          <List>
            <li>
              The <C>label</C> is the drop zone and the button at once: clicking a label opens the file input inside it,
              and its <C>on_drop</C> takes files dropped on it. Both set <C>files</C>.
            </li>
            <li>
              <C>columns, rows, problems = parse(text) if text else ([], [], [])</C> runs the helper whenever{" "}
              <C>text</C> changes, and gives empty lists while there is none.
            </li>
            <li>
              <C>status</C> is one line of text for the three states: reading, an error, or a summary of what was read.
              An error gets its own color.
            </li>
            <li>The table and the list of problems are only on the page when they have rows.</li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>Save these three files, then pick or drop each one onto the importer:</P>
          <Table
            head={["File", "What is in it"]}
            rows={SAMPLES.map((sample) => [
              <A key="a" href={`/learn-data/${sample.file}`}>
                {sample.file}
              </A>,
              sample.what,
            ])}
          />
          <LiveExample src="/live/learn/importer.js" exportName="Importer" title="importer.py, compiled and running" />
          <P>
            The first two give the same six rows and the same total, 147.40, with lines 6 and 8 listed as problems: the
            spreadsheet&apos;s mark and line endings make no difference. The third gives an error, because its{" "}
            <C>é</C> isn&apos;t UTF-8, and no table: <C>text</C> is <C>None</C>, so nothing is parsed.
          </P>
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={importer.explain} />
          <P>
            <C>picked</C> is what the file is read from. <C>text</C>, <C>reading</C> and <C>error</C> are marked{" "}
            <Strong>fetched</Strong>, as <C>fetch</C>&apos;s values are: they change when a read finishes, not when you
            set them. <C>text</C> feeds <C>columns</C>, <C>rows</C> and <C>problems</C>, and through them the table,
            the list and the status line. Picking a new file starts that chain once, at the top.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "read_text_one_name", label: "One name for three values", file: "read_text_one_name.py", output: oneName },
              { id: "read_text_encoding", label: "The encoding in state", file: "read_text_encoding.py", output: encoding },
              { id: "file_value", label: "Setting the file input's value", file: "file_value.py", output: fileValue },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>One name for the result.</Strong> <C>read_text</C> gives three values, like <C>fetch</C>. Unpack all
            three, even if you only show the text: a file that can&apos;t be read should say so.
          </li>
          <li>
            <Strong>The encoding from state.</Strong> <C>encoding=</C> is written as a string. To take more than one
            kind of file, read it both ways and keep the read that worked, as below.
          </li>
          <li>
            <Strong>Reading in a handler.</Strong> <C>read_text</C> belongs in the component&apos;s body. In a
            handler, set the file in state and let the body read it.
          </li>
          <li>
            <Strong>Trusting the header.</Strong> Compare column names after <C>strip().lower()</C>, and read with{" "}
            <C>&quot;utf-8-sig&quot;</C>, so <C>&quot;Amount &quot;</C> and a byte-order mark don&apos;t hide a column.
          </li>
        </List>
        <CodeBlock
          lang="python"
          title="UTF-8, or Latin-1 if it isn't"
          code={`utf8, reading_utf8, not_utf8 = read_text(picked, encoding="utf-8-sig")
latin1, reading_latin1, not_latin1 = read_text(picked, encoding="latin-1")
text = latin1 if not_utf8 else utf8`}
        />
        <P>
          Both reads start when a file is picked. A UTF-8 file gives <C>utf8</C>; one that isn&apos;t falls back to the
          Latin-1 read, which can read any bytes.
        </P>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "A file has just been picked and is still being read. What is `text`?",
              options: [
                { text: "None", correct: true },
                { text: "An empty string" },
                { text: "The previous file's text" },
              ],
              explanation: "text is None while a read is under way, so you can never show one file's name over another file's contents.",
            },
            {
              question: "A spreadsheet's CSV is read with encoding=\"utf-8\". Is its first column name equal to \"date\"?",
              options: [
                { text: "Yes" },
                { text: "No: it starts with the byte-order mark, \"\\ufeff\"", correct: true },
              ],
              explanation: "Plain utf-8 keeps the mark, as Python's does. utf-8-sig drops it.",
            },
            {
              question: "A Latin-1 file is read as UTF-8. What happens?",
              options: [
                { text: "text holds the contents with a few garbled letters" },
                { text: "text is None and error says the file isn't UTF-8 text", correct: true },
              ],
              explanation: "Bytes that aren't valid UTF-8 are an error, as Python raises UnicodeDecodeError.",
            },
            {
              question: "Where is the file's text read?",
              options: [
                { text: "In the browser, and it is sent nowhere", correct: true },
                { text: "On the dev server, which sends it back" },
              ],
              explanation: "read_text uses the browser's own file reading. It works with no server at all.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <><C>text, reading, error = read_text(file)</C> in the component&apos;s body reads a picked file in the browser, and reads again when the file changes.</>,
            <>Bytes that aren&apos;t valid in the encoding are an <C>error</C>, as in Python. <C>encoding=</C> takes Python&apos;s names, as a string.</>,
            <>Read CSVs with <C>&quot;utf-8-sig&quot;</C>, so the byte-order mark spreadsheets add doesn&apos;t end up in the first column&apos;s name.</>,
            <>Parse the text with plain Python, and keep the lines you can&apos;t use as problems, with their line numbers.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
