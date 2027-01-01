import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { StandInApi } from "@/components/learn/StandInApi";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo, readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("streaming");

export default async function Page() {
  const [assistant, customers, server, tests, testRun, streamJson, streamProgress, awaitAnswer] = await Promise.all([
    readLearnDemo("assistant"),
    readLearnDemo("customers"),
    readDemo("spidder/learn/streaming/server.py"),
    readDemo("spidder/learn/streaming/test_assistant.py"),
    readDemo("public/live/learn/streaming/test.txt"),
    readError("stream_json"),
    readError("stream_progress"),
    readError("await_answer"),
  ]);

  return (
    <ChapterLayout
      slug="streaming"
      learn={[
        "show an AI's reply while it is still being written, with stream=\"text\"",
        "add a Stop button that keeps what has arrived",
        "show the real progress of a long job, with stream=\"jsonl\"",
        "send an answer in pieces from FastAPI, and test a page that receives one",
      ]}
    >
      <Part id="waiting" kind="concept" title="Twelve seconds of nothing">
        <P>
          Every request so far has worked the same way: ask, wait, then get the whole answer at once. That is right for a
          list of books. It is wrong for an answer that takes long to make.
        </P>
        <P>
          Say an AI takes 12 seconds to write a reply, and has its first words ready after half a second. The server could
          send those words straight away. With <C>post</C> as you know it, the page shows none of them until the last one
          is written:
        </P>
        <Table
          head={["", "The whole answer at once", "As it arrives"]}
          rows={[
            ["First words on the page", "after 12 seconds", "after half a second"],
            ["The answer is going wrong", "wait for all of it", "press Stop after two lines"],
            ["The connection drops at second 10", "nothing to show", "ten seconds of text, and an error"],
          ]}
        />
        <Definition term="Streaming">
          Sending an answer in pieces, as each is ready, over one request. The total time is the same. What changes is how
          long someone looks at nothing.
        </Definition>
        <P>
          Use it when an answer takes seconds: AI replies, the log of a deploy, an import of 5,000 rows. An ordinary list
          or form doesn&apos;t need it.
        </P>
      </Part>

      <Part id="text" kind="concept" title="Text that grows">
        <P>
          Add <C>stream=&quot;text&quot;</C> to the <C>post</C> you already know, and take its fourth name, the answer. It
          is new in spidder 0.24.11.
        </P>
        <CodeBlock lang="python" code={`ask, asking, error, answer = post("/api/chat", stream="text")`} />
        <P>
          <C>answer</C> is a live value like any other. It starts as <C>&quot;&quot;</C>, and each piece that arrives is
          added to its end. Wherever the page shows it, the text grows:
        </P>
        <Timeline
          steps={[
            { label: "ask(...)", body: <><C>asking</C> is True, and <C>answer</C> is <C>&quot;&quot;</C>.</> },
            { label: "A piece", body: <><C>answer</C> is <C>&quot;Sunlight &quot;</C>. The page shows it.</> },
            { label: "A piece", body: <><C>answer</C> is <C>&quot;Sunlight is &quot;</C>. Only the text changes.</> },
            { label: "The end", body: <><C>asking</C> is False, and <C>then=</C> runs once, with the whole text.</> },
          ]}
        />
        <List>
          <li>
            <Strong>It is never None.</Strong> Without <C>stream=</C> the answer is <C>None</C> until it comes. Here it is
            text from the start, so <C>answer or &quot;Thinking…&quot;</C> is all a waiting message takes.
          </li>
          <li>
            <Strong>A fast server doesn&apos;t slow the page.</Strong> Pieces that arrive between two screen refreshes make
            one update.
          </li>
          <li>
            <Strong>Asking again starts again</Strong>, from <C>&quot;&quot;</C>.
          </li>
        </List>
        <H3>Stop</H3>
        <P>
          <C>ask.cancel()</C> stops it. The text so far stays in <C>answer</C>, there is no error, and <C>then=</C>{" "}
          doesn&apos;t run, because the answer never finished. The connection closes, so the server can stop working too.
        </P>
        <H3>When the connection drops</H3>
        <P>
          <C>error</C> gets a message, and the text so far stays. Show both: half an answer with a note is worth more than
          the note alone. <C>retries=</C> from <A href={chapterHref("network-failures")}>When the network fails</A> works
          here only until the first piece. After that, a second try could repeat what is already on the page.
        </P>
      </Part>

      <Part id="assistant" kind="build" title="Build an assistant with a Stop button">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="assistant.py" code={assistant.python} />
          <List>
            <li>
              <C>messages</C> holds what is finished. <C>answer</C> holds what is being written, and is shown below the
              list. When the answer is complete, <C>then=</C> moves it into the list.
            </li>
            <li>
              <C>stop</C> cancels, then adds the unfinished text to the list itself, since <C>then=</C> won&apos;t run.
            </li>
            <li>
              <C>asking or (error and answer)</C> keeps the half-written answer on the page after a lost connection.
            </li>
            <li>
              <C>aria_live=&quot;polite&quot;</C> is on the list of finished messages, and not on the one being written. A
              screen reader then reads each answer once, whole, instead of starting again at every word.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            The server below runs in your browser, and there is no AI in it: it has its answers written ahead, and sends
            them a word at a time. Try these:
          </P>
          <List>
            <li>Press a question. The answer grows, and the log counts its pieces.</li>
            <li>
              Press another and then <Strong>Stop</Strong>. What was written stays, and the log shows where it stopped.
            </li>
            <li>
              Tick <Strong>Lose the connection half-way</Strong> and ask again. Half the answer stays, with the error under
              it.
            </li>
          </List>
          <StandInApi src="/live/learn/assistant.js" exportName="Assistant" title="assistant.py, compiled and running" stream />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={assistant.explain} />
          <P>
            <C>answer</C> reaches two places: whether its message shows, and that message&apos;s text. So a new word writes
            one piece of text. The messages above it, the questions and the form are not touched, however long the answer
            gets.
          </P>
        </Step>
      </Part>

      <Part id="records" kind="concept" title="Records instead of text">
        <P>
          A long job has more to say than text: how far it is, and what went wrong. For that, the server sends a small
          record at a time, and <C>stream=&quot;jsonl&quot;</C> collects them:
        </P>
        <CodeBlock lang="python" code={`start, importing, error, steps = post("/api/customers/import", stream="jsonl")`} />
        <Definition term="JSON Lines">
          One JSON value on each line, with a line break after each. The page can read a line as soon as it is complete.
          Ordinary JSON can&apos;t be read that way, as a list isn&apos;t finished until its last bracket.
        </Definition>
        <CodeBlock
          lang="bash"
          title="What the server sends"
          code={`{"done": 10, "total": 200, "problem": null}
{"done": 20, "total": 200, "problem": null}
{"done": 30, "total": 200, "problem": null}
{"done": 37, "total": 200, "problem": "no email address"}`}
        />
        <P>
          <C>steps</C> starts as <C>[]</C> and gains a dict for each line. The newest is <C>steps[-1]</C>, and the rest of
          the page is worked out from the list, like any other <A href={chapterHref("computed")}>computed value</A>.
        </P>
      </Part>

      <Part id="customers" kind="build" title="Build an import that says how far it is">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="customers.py" code={customers.python} />
          <List>
            <li>
              <C>done</C>, <C>total</C> and <C>problems</C> all come from <C>steps</C>. Nothing else is kept, so they
              can&apos;t disagree.
            </li>
            <li>
              <C>if steps</C> guards <C>steps[-1]</C>: before the first line arrives, the list is empty.
            </li>
            <li>
              The bar is HTML&apos;s own <C>progress</C> element. <C>total or 1</C> is there because its <C>max</C>{" "}
              can&apos;t be 0. Browsers draw its parts themselves, so each needs a class of its own to take a colour.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Two of the 200 customers can&apos;t be imported. Each shows as soon as the server meets it, while the import
            goes on:
          </P>
          <StandInApi src="/live/learn/customers.js" exportName="ImportCustomers" title="customers.py, compiled and running" stream />
          <Callout kind="warning" title="Stop is not undo">
            Stopping an import leaves in place what was already saved. Say how many were done, as the status line does, so
            nobody has to guess.
          </Callout>
        </Step>
      </Part>

      <Part id="server" kind="build" title="The server's side">
        <P>
          The server needs nothing from spidder. In FastAPI, write a function that <C>yield</C>s each piece, and return it
          in a <C>StreamingResponse</C>. This one file answers both demos:
        </P>
        <CodeBlock lang="python" title="server.py" code={server} />
        <P>
          To run them on your machine, put it beside <C>assistant.py</C> and <C>customers.py</C>, and use two terminals:
        </P>
        <CodeBlock
          lang="bash"
          title="Terminal"
          code={`pip install fastapi uvicorn
uvicorn server:app --port 8001`}
        />
        <CodeBlock lang="bash" title="A second terminal" code={`spidder dev assistant.py --api http://127.0.0.1:8001`} />
        <P>
          For a real AI, replace the loop in <C>write_answer</C> with your provider&apos;s streaming call, and{" "}
          <C>yield</C> the text of each piece it gives.
        </P>
        <Callout kind="warning" title="Keep the key on the server">
          Call the AI from the server, never from the page. Everything in a page can be read by whoever opens it, and a key
          found there is a key they can spend.
        </Callout>
        <H3>Online, nothing appears until the end</H3>
        <P>
          Then something between your server and the page is collecting the pieces and sending them together. It is a
          setting, not your code:
        </P>
        <List>
          <li>
            <Strong>nginx</Strong> does this unless told otherwise. Send the header <C>X-Accel-Buffering: no</C> with the
            answer: <C>{'StreamingResponse(..., headers={"X-Accel-Buffering": "no"})'}</C>.
          </li>
          <li>
            <Strong>Compression</Strong> can hold pieces back too. Leave it off for this address.
          </li>
        </List>
      </Part>

      <Part id="tests" kind="build" title="Test it">
        <P>
          A test needs an answer in pieces, and time to look between them. <C>mock_fetch</C>, which stands in for the
          server, takes both. <A href={chapterHref("testing")}>Testing your components</A> explains the rest of this file:
        </P>
        <CodeBlock lang="python" title="test_assistant.py" code={tests} />
        <Table
          head={["Given to mock_fetch", "Is"]}
          rows={[
            [<C key="a">pieces=</C>, <>the pieces in order: text for <C key="b">&quot;text&quot;</C>, dicts for <C key="c">&quot;jsonl&quot;</C></>],
            [<C key="a">delay=</C>, "seconds before the first piece"],
            [<C key="a">every=</C>, "seconds between two pieces"],
            [<C key="a">cut_off=True</C>, "the connection is lost after the last piece"],
          ]}
        />
        <P>
          <C>wait(1)</C> moves the test&apos;s clock, so these seconds don&apos;t really pass:
        </P>
        <CodeBlock lang="bash" title="Terminal" code={`$ spidder test\n${testRun.trimEnd()}`} />
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "await_answer", label: "async and await", file: "await_answer.py", output: awaitAnswer },
              { id: "stream_json", label: "stream=\"json\"", file: "stream_json.py", output: streamJson },
              { id: "stream_progress", label: "Upload progress too", file: "stream_progress.py", output: streamProgress },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>async and await.</Strong> On the server you may write <C>async def</C>. In a component there is nothing
            to wait for: the values change by themselves, and the page follows.
          </li>
          <li>
            <Strong>stream=&quot;json&quot;.</Strong> The name says what the server sends. An ordinary JSON answer arrives
            whole, so leave <C>stream=</C> out for it.
          </li>
          <li>
            <Strong>Upload progress too.</Strong> The fifth name counts the bytes of a file going up, and a browser
            can&apos;t report that and give the answer in pieces. Upload first, then ask for the result.
          </li>
          <li>
            <Strong>Keeping the answer only in then=.</Strong> It doesn&apos;t run after Stop or a lost connection. What
            you want to keep then is in <C>answer</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "Someone presses Stop half-way through an answer. What does error hold?",
              options: [
                { text: "None", correct: true },
                { text: "A message that the request was cancelled" },
              ],
              explanation: "Stopping is what they asked for, so it isn't an error. The text so far stays in answer, and then= doesn't run.",
            },
            {
              question: "With retries=3, the connection drops after the tenth word. How many more times does spidder ask?",
              options: [
                { text: "None", correct: true },
                { text: "Three" },
              ],
              explanation: "retries= counts only until the first piece. Asking again after that could repeat what is already on the page, or do the work twice.",
            },
            {
              question: "A server answers with one JSON list of 50 products. Which do you use?",
              options: [
                { text: "stream=\"jsonl\"" },
                { text: "stream=\"text\"" },
                { text: "fetch without stream=", correct: true },
              ],
              explanation: "One JSON list can't be read until its last bracket arrives. stream=\"jsonl\" is for one value on each line.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <><C>stream=&quot;text&quot;</C> gives text that starts as <C>&quot;&quot;</C> and grows. <C>stream=&quot;jsonl&quot;</C> gives a list that starts as <C>[]</C> and gains a value for each line.</>,
            <><C>cancel()</C> stops it and keeps what came. So does a lost connection, which also sets <C>error</C>.</>,
            <><C>then=</C> runs once, at the end, with the whole answer, and only if there was an end.</>,
            <>The server yields the pieces: <C>StreamingResponse</C> in FastAPI. A server in front of it may hold them back.</>,
            <><C>mock_fetch(pieces=...)</C> answers in pieces in a test, on the test&apos;s own clock.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
