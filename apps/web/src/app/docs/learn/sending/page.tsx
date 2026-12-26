import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { StandInApi } from "@/components/learn/StandInApi";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readError, readLearnDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("sending");

export default async function Page() {
  const [sending, sendOneName, fetchThen, requestInHandler] = await Promise.all([
    readLearnDemo("sending"),
    readError("send_one_name"),
    readError("fetch_then"),
    readError("request_in_handler"),
  ]);

  return (
    <ChapterLayout
      slug="sending"
      learn={[
        "send changes to a server with post, put, patch and delete",
        "disable a button while its request is out, so a double click can't send twice",
        "refresh what you show once the server has accepted a change, with then=",
        "send a sign-in token in a header, and use your own backend while developing",
      ]}
    >
      <Part id="sending" kind="concept" title="Reading is half of it">
        <P>
          <C>fetch</C> from the <A href={chapterHref("fetching")}>last chapter</A> reads. Real apps also write: add an item,
          save a setting, delete a row. Over HTTP, each kind of change has its own <Strong>method</Strong>:
        </P>
        <Table
          head={["Method", "Means", "spidder"]}
          rows={[
            ["POST", "create something new", <C key="a">post(url)</C>],
            ["PUT", "replace something whole", <C key="a">put(url)</C>],
            ["PATCH", "change part of something", <C key="a">patch(url)</C>],
            ["DELETE", "remove something", <C key="a">delete(url)</C>],
          ]}
        />
        <P>
          They differ from <C>fetch</C> in one way that matters: a read happens by itself as soon as the component appears,
          but a change must happen <Strong>only when the user asks</Strong>. So these give you a function to call, not data:
        </P>
        <CodeBlock lang="python" code={`create, creating, create_error = post("/api/todos", then=reload)`} />
        <Table
          head={["Name", "Is"]}
          rows={[
            [<C key="a">create</C>, <>the function that sends. Call it with an optional body: <C key="b">create({"{"}&quot;text&quot;: text{"}"})</C></>],
            [<C key="a">creating</C>, <><C key="b">True</C> while its request is out</>],
            [<C key="a">create_error</C>, <>a message when it fails, such as <C key="b">&quot;500 Internal Server Error&quot;</C>, with what the server said after it when it sent a short message, as in <C key="d">&quot;422 Unprocessable Content: name is required&quot;</C>; otherwise <C key="c">None</C></>],
            ["a fourth name", "optional: the server's answer, such as the item it created"],
          ]}
        />
        <P>
          Nothing is sent when the component appears. Something is sent each time you call <C>create</C>, usually from a
          click or a form&apos;s <C>on_submit</C>.
        </P>
        <H3>What gets sent</H3>
        <List>
          <li>
            A <Strong>dict or a list</Strong> is sent as JSON, with the header <C>Content-Type: application/json</C>.
          </li>
          <li>
            A <Strong>string</Strong> is sent as plain text.
          </li>
          <li>
            <Strong>No argument</Strong> sends no body, which is what <C>delete</C> usually wants.
          </li>
        </List>
        <H3>The keywords</H3>
        <Table
          head={["Keyword", "Does"]}
          rows={[
            [<C key="a">then=</C>, <>runs after the server accepts the change: <C key="b">reload</C>, a callback prop, a setter, such as <C key="c">then=set_user</C>, a lambda that receives the answer, or a <C key="d">def</C> of the component&apos;s by name, such as <C key="e">then=saved</C> (from 0.19.1)</>],
            [<C key="a">headers=</C>, "a dict of headers to send, such as a sign-in token"],
            [<C key="a">credentials=</C>, <><C key="b">&quot;omit&quot;</C>, <C key="c">&quot;same-origin&quot;</C> or <C key="d">&quot;include&quot;</C>, to send cookies to another origin</>],
          ]}
        />
      </Part>

      <Part id="build" kind="build" title="Build a to-do list that saves">
        <Step n={1} title="The server">
          <P>
            This site is static, so the demo talks to a <Strong>stand-in server that runs in your browser</Strong>. It keeps
            the to-do list in memory, answers each request after 700 ms so you can watch the in-between states, and logs
            every request it receives. The compiled code doesn&apos;t know: it calls the browser&apos;s real{" "}
            <C>fetch</C>, as it would with your server.
          </P>
          <Table
            head={["Request", "Answer"]}
            rows={[
              [<C key="a">GET /learn-api/todos</C>, "the list"],
              [<C key="a">POST /learn-api/todos</C>, <>creates an item from <C key="b">{"{"}&quot;text&quot;: ...{"}"}</C>, answers it</>],
              [<C key="a">PATCH /learn-api/todos/2</C>, <>changes item 2, such as <C key="b">{"{"}&quot;done&quot;: true{"}"}</C></>],
              [<C key="a">DELETE /learn-api/todos/2</C>, <>removes item 2, answers <C key="b">204 No Content</C></>],
            ]}
          />
        </Step>
        <Step n={2} title="Write it">
          <CodeBlock lang="python" title="sending.py" code={sending.python} />
          <List>
            <li>
              <C>Todos</C> reads the list with <C>fetch</C>, which also gives <C>reload</C>.
            </li>
            <li>
              <C>post(..., then=...)</C> gives <C>create</C>. The form calls it on submit, with the text as JSON. Once the
              server has created the item, <C>then=</C> clears the box and reloads the list.
            </li>
            <li>
              Each <C>TodoRow</C> declares its own <C>patch</C> and <C>delete</C>, with its item&apos;s id in the URL. Its{" "}
              <C>then=</C> is the parent&apos;s <C>reload</C>, passed down as the callback prop <C>on_changed</C>.
            </li>
            <li>
              Buttons are disabled while their request is out: <C>disabled=creating</C>, <C>disabled=removing</C>.
            </li>
          </List>
        </Step>
        <Step n={3} title="Run it">
          <P>
            Add a task, tick one, delete one, and watch the log. Then tick <Strong>Fail the next change</Strong> and try
            again: the error shows, and the list is left as it was.
          </P>
          <StandInApi src="/live/learn/sending.js" exportName="Todos" title="sending.py, compiled and running" />
        </Step>
        <Step n={4} title="Read its wires">
          <WireMap explain={sending.explain} />
          <P>
            Values a request sets are labelled <Strong>set by a request</Strong>. <C>removing</C> has two wires, to the
            button&apos;s <C>disabled</C> and its text: that is the &quot;Deleting…&quot; you saw.
          </P>
        </Step>
      </Part>

      <Part id="handled" kind="concept" title="What can go wrong, handled">
        <Table
          head={["Problem", "What spidder does"]}
          rows={[
            [
              <>
                <Strong key="a">Double submit.</Strong> Someone double-clicks Save, and two items are created.
              </>,
              <>While a request is out, further calls are ignored. Meanwhile <C key="b">creating</C> is <C key="c">True</C>, to disable the button.</>,
            ],
            [
              <>
                <Strong key="a">A stale list.</Strong> The server changed, but the page still shows the old list.
              </>,
              <><C key="b">then=reload</C> fetches the list again once the server has accepted the change.</>,
            ],
            [
              <>
                <Strong key="a">Failure.</Strong> The server rejects the change.
              </>,
              <>The error value holds the message, and <C key="b">then=</C> does not run, so nothing pretends it worked.</>,
            ],
            [
              <>
                <Strong key="a">Leaving mid-save.</Strong> The component closes while its request is out.
              </>,
              "The request is cancelled, and nothing is written afterwards.",
            ],
            [
              <>
                <Strong key="a">An empty answer.</Strong> DELETE usually answers 204 No Content.
              </>,
              <>An empty answer is <C key="b">None</C>, not an error.</>,
            ],
          ]}
        />
        <Timeline
          steps={[
            { label: "You click Delete", body: <><C>remove()</C> sends <C>DELETE /learn-api/todos/2</C>. <C>removing</C> becomes <C>True</C>.</> },
            { label: "Its wires write", body: <>The button is disabled and reads &quot;Deleting…&quot;. A second click is ignored.</> },
            { label: "The server answers 204", body: <><C>removing</C> goes back to <C>False</C>, and <C>then=</C> runs the parent&apos;s <C>reload</C>.</> },
            { label: "The list arrives", body: <>The keyed list removes that one row. The other rows are not touched.</> },
          ]}
        />
        <Definition term="Optimistic update">
          Showing a change before the server confirms it, and undoing it if the request fails. This chapter&apos;s list
          changes once the server has answered. From spidder 0.19.0, <C>optimistic=</C> on <C>post</C>, <C>put</C>,{" "}
          <C>patch</C> and <C>delete</C> does it for you (see <A href="/docs/sending">Sending data</A>).
        </Definition>
      </Part>

      <Part id="row-urls" kind="concept" title="Why each row has its own delete">
        <P>
          <C>delete(f&quot;/api/todos/{"{"}todo[&apos;id&apos;]{"}"}&quot;)</C> lives inside <C>TodoRow</C>, so every row
          has its own function, pending flag and error. Deleting one row disables only that row&apos;s button.
        </P>
        <P>
          The URL is read <Strong>when the function is called</Strong>, not when the component appears, so it always uses
          the current values. That is why a URL can safely read props and state.
        </P>
      </Part>

      <Part id="headers" kind="concept" title="Headers, tokens and your own backend">
        <H3>A sign-in token</H3>
        <P>Most APIs want to know who is asking. Send a token in a header:</P>
        <CodeBlock
          lang="python"
          code={`token, set_token = state("")
me, loading, error = fetch("/api/me", headers={"Authorization": f"Bearer {token}"})
save, saving, save_error = put("/api/me", headers={"Authorization": f"Bearer {token}"})`}
        />
        <P>
          <C>fetch</C> takes <C>headers=</C> and <C>credentials=</C> too. A header that reads state is a live value like
          the URL, so when <C>token</C> changes, <C>fetch</C> fetches again with the new one. <C>spidder explain</C> shows
          it as a wire to &quot;the headers <C>me</C> fetches with&quot;.
        </P>
        <H3>Your own backend while developing</H3>
        <P>
          Your API probably runs in FastAPI, Django or Flask on its own port, say 5000. The page <C>spidder dev</C>{" "}
          serves is on port 8000, so <C>fetch(&quot;/api/todos&quot;)</C> asks the dev server, which has no such route. And
          calling port 5000 directly is blocked by the browser&apos;s <Strong>cross-origin</Strong> rules, unless the
          backend is set up to allow it.
        </P>
        <P>The answer, as in Vite, is a proxy: the dev server forwards every request under <C>/api/</C> to your backend.</P>
        <CodeBlock lang="bash" code={`spidder dev --api http://127.0.0.1:5000`} />
        <P>Or make it the project&apos;s default in <C>pyproject.toml</C>:</P>
        <CodeBlock
          lang="bash"
          title="pyproject.toml"
          code={`[tool.spidder]
entry = "app.py"
api = "http://127.0.0.1:5000"`}
        />
        <P>
          For a FastAPI backend, spidder can also write its addresses and types into a Python file for your page:{" "}
          <A href={chapterHref("fastapi")}>Connect a FastAPI backend</A> builds one from the start.
        </P>
        <P>
          The method, headers and body are forwarded, and the backend&apos;s answer comes back unchanged. If the backend
          isn&apos;t running, the request fails with &quot;spidder dev could not reach the API at … Is the backend
          running?&quot;
        </P>
        <P>
          If it is a FastAPI backend, <C>spidder api</C> can write the addresses and the types for you:{" "}
          <A href="/docs/fastapi">A FastAPI backend</A> shows how.
        </P>
        <Callout kind="note" title="In production">
          The proxy is for development only. In production, serve the built <C>dist/</C> folder and your API from the same
          origin, or allow the site&apos;s origin in your backend.
        </Callout>
        <Definition term="Proxy">
          A server in the middle that forwards requests. Here, the dev server forwards <C>/api/</C> to your backend.
        </Definition>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "send_one_name", label: "One name for post", file: "send_one_name.py", output: sendOneName },
              { id: "fetch_then", label: "then= on fetch", file: "fetch_then.py", output: fetchThen },
              { id: "request_in_handler", label: "A request in a handler", file: "request_in_handler.py", output: requestInHandler },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Unpacking into one name.</Strong> Like <C>fetch</C>, <C>post</C> gives three or four values.
          </li>
          <li>
            <Strong>Making the request in the handler.</Strong> <C>put(...)</C> goes on a line of the component&apos;s
            body, once, and the handler calls the function it gives. Since spidder 0.19.1 the error shows the line to
            write.
          </li>
          <li>
            <Strong>Calling the function instead of passing it.</Strong> <C>on_click=remove</C> passes it, and it sends on
            click. To send a body, wrap it: <C>on_click=lambda: toggle({"{"}&quot;done&quot;: True{"}"})</C>.
          </li>
          <li>
            <Strong>Putting <C>then=</C> on <C>fetch</C>.</Strong> <C>fetch</C> needs none: its values change when the
            answer arrives. Take its <C>reload</C> and give that to the <C>post</C>.
          </li>
          <li>
            <Strong>Forgetting <C>then=</C>.</Strong> Without it the server changes, but the list on the page doesn&apos;t
            until something fetches it again.
          </li>
        </List>
        <Callout kind="note" title="What isn't covered">
          No offline queue: a request that fails after its <C>retries=</C> stays failed, and the user tries again.
          Files have <A href={chapterHref("uploads")}>a chapter of their own</A>.
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "When does `create, creating, error = post(url)` send a request?",
              options: [
                { text: "When the component appears, like fetch" },
                { text: "Each time create is called, usually from a click or a submit", correct: true },
                { text: "When url changes" },
              ],
              explanation: "A change must only happen when the user asks, so post gives a function to call, not data.",
            },
            {
              question: "Someone double-clicks Add. How many items are created?",
              options: [
                { text: "Two" },
                { text: "One: while a request is out, further calls are ignored", correct: true },
                { text: "None: the second click cancels the first" },
              ],
              explanation: "spidder ignores calls while one is out, and `creating` is True meanwhile so the button can be disabled.",
            },
            {
              question: "The server answers 500. Does `then=reload` run?",
              options: [
                { text: "Yes, so the list shows the failed change" },
                { text: "No: then= only runs when the request succeeds, and the error value holds the message", correct: true },
              ],
              explanation: "Nothing pretends a failed change worked.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>send, sending, error = post(url)</C>, and the same for <C>put</C>, <C>patch</C> and <C>delete</C>. Call{" "}
              <C>send(body)</C> to send.
            </>,
            <>A dict or list is sent as JSON, a string as text, nothing as no body.</>,
            <>
              <C>then=reload</C> refreshes after a success; a double call sends once; failure leaves <C>then=</C> unrun.
            </>,
            <>
              <C>headers=</C> and <C>credentials=</C> for tokens and cookies; <C>spidder dev --api</C> forwards{" "}
              <C>/api/</C> to your backend.
            </>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
