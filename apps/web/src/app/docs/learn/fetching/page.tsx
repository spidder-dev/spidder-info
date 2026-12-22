import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo, readError, readLearnDemo } from "@/lib/demos";
import { chapterHref, chapterIndex } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("fetching");

export default async function Page() {
  const [people, team, peopleJson, fetchOneName] = await Promise.all([
    readLearnDemo("people"),
    readLearnDemo("team"),
    readDemo("public/learn-data/people.json"),
    readError("fetch_one_name"),
  ]);

  return (
    <ChapterLayout
      slug="fetching"
      learn={[
        "load JSON from a server with fetch, and show it while it loads and when it fails",
        "make a request follow state, so picking something else fetches again, with no dependency list",
        "understand the three things that go wrong with fetching, and how spidder handles each",
        "reload on demand, and fetch nothing until there is something to fetch",
      ]}
    >
      <Part id="fetch" kind="concept" title="Asking a server for data">
        <P>
          Most apps show data that lives somewhere else: a list of users, an order, today&apos;s weather. The page asks a
          server for it over HTTP, the server answers, usually with JSON, and the page shows the answer. That request
          takes time, and it can fail.
        </P>
        <Definition term="Fetch">
          Asking a server for data over HTTP. In spidder, <C>fetch(url)</C> makes the request and gives you live values
          that follow it.
        </Definition>
        <CodeBlock lang="python" code={`users, loading, error = fetch("/api/users")`} />
        <Table
          head={["Value", "Holds"]}
          rows={[
            [<C key="a">users</C>, <>the parsed JSON (or the text, for a text response); <C key="b">None</C> until it arrives</>],
            [<C key="a">loading</C>, <><C key="b">True</C> while a request is out</>],
            [<C key="a">error</C>, <>a message when it fails, such as <C key="b">&quot;404 Not Found&quot;</C>; otherwise <C key="c">None</C></>],
            [<C key="a">reload</C>, <>optional fourth name: a function that fetches again</>],
          ]}
        />
        <P>
          All three are live values, like state. Show them, and their wires write when the request moves on: the page
          shows &quot;Loading&quot;, then the data or the error, by itself. You name them as you like:{" "}
          <C>team, loading, error</C> reads better than <C>data</C> when you know what it is.
        </P>
        <H3>The shape of a view that fetches</H3>
        <P>Nearly every fetching view chooses between three things, which is a conditional you already know:</P>
        <CodeBlock
          lang="python"
          code={`p("Loading...") if loading
else p(f"Could not load: {error}") if error
else ul([li(user["name"], key=user["id"]) for user in users])`}
        />
      </Part>

      <Part id="refetch" kind="concept" title="Fetching again, with no dependency list">
        <P>The URL can read state. Then changing that state fetches again, by itself:</P>
        <CodeBlock lang="python" code={`person, loading, error = fetch(f"/api/people/{person_id}")`} />
        <P>
          The compiler treats the URL like any other live value: it reads <C>person_id</C>, so it gets a wire from{" "}
          <C>person_id</C>. When <C>person_id</C> changes, the wire runs, and the wire&apos;s job is to make a new request.
          It is the same mechanism as text that follows state, pointed at the network instead of a text node.
        </P>
        <P>React needs you to list this dependency by hand:</P>
        <CodeBlock
          lang="tsx"
          title="React"
          code={`useEffect(() => {
  fetch(\`/api/people/\${personId}\`).then(/* ... */);
}, [personId]);   // leave personId out, and it never refetches`}
        />
        <P>
          A missing entry in that list is a bug that only shows when the app runs. In spidder the dependency is read from
          the code itself, so it can&apos;t be missing. <C>spidder explain</C> shows it as a wire.
        </P>
      </Part>

      <Part id="build" kind="build" title="Build a team list with details">
        <Step n={1} title="The data">
          <P>
            The demo reads small JSON files this site serves, standing in for a server: a list of people, and one file of
            details per person.
          </P>
          <CodeBlock lang="javascript" title="/learn-data/people.json" code={peopleJson} numbers={false} />
          <P>
            There are details files for Ada, Grace and Linus, but <Strong>not for Margaret</Strong>, so picking her
            shows what a failed request looks like.
          </P>
        </Step>
        <Step n={2} title="Write it">
          <CodeBlock lang="python" title="people.py" code={people.python} />
          <List>
            <li>
              <C>People</C> fetches the list once. Its URL reads no state, so it never fetches again on its own.
            </li>
            <li>
              <C>Details</C> takes the picked id as a prop, and its URL reads it. Picking someone else changes the prop,
              which fetches that person&apos;s file.
            </li>
            <li>
              <C>fetch</C> gives <C>Details</C> a fourth value, <C>reload</C>, and the Reload button calls it.
            </li>
            <li>
              Both components use the three-way conditional: loading, error, or the data.
            </li>
          </List>
        </Step>
        <Step n={3} title="Run it">
          <P>
            Pick each person in turn, then Margaret. The files are small and close, so &quot;Loading...&quot; may only
            flash; on a real network it shows for as long as the request takes.
          </P>
          <LiveExample src="/live/learn/people.js" exportName="People" title="people.py, compiled and running" />
        </Step>
        <Step n={4} title="Read its wires">
          <WireMap explain={people.explain} />
          <P>
            Two new kinds of line appear. Values from <C>fetch</C> are labelled <Strong>fetched</Strong>, and{" "}
            <C>person_id</C> has a wire to <Strong>the URL <C>person</C> fetches</Strong>: that wire is the refetch.
          </P>
        </Step>
      </Part>

      <Part id="races" kind="concept" title="The three things that go wrong, handled">
        <P>Fetching by hand has three classic bugs. spidder handles each one for you:</P>
        <Table
          head={["Problem", "What spidder does"]}
          rows={[
            [
              <>
                <Strong key="a">Answers out of order.</Strong> You pick Ada, then Grace. Ada&apos;s slow answer arrives
                last and shows the wrong person.
              </>,
              "The older request is cancelled, and any answer to it is ignored. Only the newest request can write.",
            ],
            [
              <>
                <Strong key="a">Leaving mid-request.</Strong> The details panel closes while its data is still loading.
              </>,
              "The request is cancelled when its component leaves, and nothing is written afterwards.",
            ],
            [
              <>
                <Strong key="a">Nothing to fetch yet.</Strong> The URL depends on something not chosen yet.
              </>,
              <>A URL of <C key="b">None</C> fetches nothing: <C key="c">fetch(f&quot;/u/{"{id}"}&quot; if id else None)</C></>,
            ],
          ]}
        />
        <Definition term="Stale response">
          An answer to a request that has since been replaced by a newer one. spidder never shows one.
        </Definition>
        <P>
          The second row is the ownership from the <A href={chapterHref("lifetime")}>lifetime chapter</A> again: a
          request belongs to the component that made it. And two changes in one click make one request, for the final
          URL, because changes in one handler are applied together (
          <A href={chapterHref("under-the-hood")}>chapter {chapterIndex("under-the-hood") + 1}</A>).
        </P>
        <Timeline
          steps={[
            { label: "You pick Ada", body: <>The URL becomes <C>/people/1.json</C>. A request starts; <C>loading</C> is <C>True</C>.</> },
            { label: "You pick Grace before it answers", body: <>The URL changes again. Ada&apos;s request is cancelled, and Grace&apos;s starts.</> },
            { label: "Grace's answer arrives", body: <><C>person</C> is set, <C>loading</C> goes back to <C>False</C>, and their wires write.</> },
            { label: "Ada's answer never lands", body: <>It was cancelled, and even if it arrived, a stale answer is ignored.</> },
          ]}
        />
      </Part>

      <Part id="library" kind="concept" title="Less to write: AsyncView">
        <P>
          The three-way conditional is so common that <C>spidder.ui</C> has it ready-made. <C>AsyncView</C> takes the
          values <C>fetch</C> gives and shows a <C>Spinner</C> while loading, an <C>Alert</C> on error, and your content
          once it is here:
        </P>
        <CodeBlock
          lang="python"
          code={`team, loading, error = fetch("/api/team")
AsyncView(loading, error, children=ul([li(p["name"], key=p["id"]) for p in team]))`}
        />
        <P>
          Here it is with the same team list, plus a <C>Toast</C> from the{" "}
          <A href={chapterHref("library")}>library</A> that confirms each reload and closes itself after two seconds,
          with the <C>after</C> timer from the <A href={chapterHref("lifetime")}>lifetime chapter</A>:
        </P>
        <CodeBlock lang="python" title="team.py" code={team.python} />
        <LiveExample src="/live/learn/team.js" exportName="Team" light title="team.py, compiled and running" />
        <P>
          Click Reload. The list shows a spinner while the request is out, then the team, and the toast appears in the
          corner of the frame.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[{ id: "fetch_one_name", label: "One name for fetch", file: "fetch_one_name.py", output: fetchOneName }]}
          />
        </div>
        <List>
          <li>
            <Strong>Unpacking into one name.</Strong> <C>fetch</C> gives three values, or four with <C>reload</C>. One
            name can&apos;t hold &quot;the data, whether it is loading, and what went wrong&quot;.
          </li>
          <li>
            <Strong>Reading the data before it arrives.</Strong> The data is <C>None</C> until the answer comes. Show it
            only in the branch after <C>loading</C> and <C>error</C>, or write{" "}
            <C>person[&quot;bio&quot;] if person else &quot;&quot;</C>.
          </li>
          <li>
            <Strong>A file opened from disk.</Strong> Browsers refuse to fetch from a page opened as a <C>file://</C>{" "}
            path. Use <C>spidder dev</C>, or serve the built <C>dist/</C> folder.
          </li>
        </List>
        <Callout kind="note" title="What isn't covered yet">
          <C>fetch</C> only reads (HTTP GET). Sending data (POST, PUT, PATCH, DELETE) and headers, such as a sign-in
          token, are the <A href={chapterHref("sending")}>next chapter</A>. There is no caching: two components fetching the same URL make two requests.{" "}
          <C>reload</C> tries again by hand, and from spidder 0.19.0 <C>fetch(url, retries=3)</C> tries again by itself
          when the network fails or the server is busy (see <A href="/docs/fetching">Loading data</A>).
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "`fetch(f\"/api/people/{person_id}\")`. What makes it fetch again?",
              options: [
                { text: "Calling it again from a handler" },
                { text: "A dependency list naming person_id" },
                { text: "person_id changing: the URL reads it, so it has a wire from it", correct: true },
              ],
              explanation: "The URL is a live value. Changing what it reads runs its wire, and that wire makes a new request.",
            },
            {
              question: "You pick Ada, then Grace, quickly. Ada's answer is slower. What do you see?",
              options: [
                { text: "Grace, then Ada once her answer arrives" },
                { text: "Grace: Ada's request was cancelled, and a stale answer is ignored", correct: true },
                { text: "Whichever answer arrives last" },
              ],
              explanation: "Only the newest request can write. Out-of-order answers can't show the wrong person.",
            },
            {
              question: "What does `fetch(url if ready else None)` do while ready is False?",
              options: [
                { text: "Fetches the URL \"None\"" },
                { text: "Nothing: a None URL fetches nothing, and it fetches once ready becomes True", correct: true },
                { text: "Raises an error" },
              ],
              explanation: "None means there is nothing to fetch yet. The URL is still a live value, so it fetches as soon as it has one.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>data, loading, error = fetch(url)</C> gives three live values; add a fourth name for <C>reload</C>.
            </>,
            <>When the URL reads state, changing that state fetches again. The dependency comes from the code.</>,
            <>Old requests are cancelled and stale answers ignored; leaving cancels; a <C>None</C> URL fetches nothing.</>,
            <>
              Show loading, error or data with a conditional, or with <C>AsyncView</C>.
            </>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
