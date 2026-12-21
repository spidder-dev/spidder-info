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

export const metadata = chapterMetadata("network-failures");

export default async function Page() {
  const [playlist, fetchOptimistic, optimisticCall, retriesMany] = await Promise.all([
    readLearnDemo("playlist"),
    readError("fetch_optimistic"),
    readError("optimistic_call"),
    readError("retries_many"),
  ]);

  return (
    <ChapterLayout
      slug="network-failures"
      learn={[
        "tell the failures worth trying again from the ones that are an answer",
        "retry a busy server or a dropped connection with retries=, and know how long it waits",
        "show a change before the server answers with optimistic=, and how it is put back",
        "choose which requests are safe to send twice",
      ]}
    >
      <Part id="failures" kind="concept" title="Four ways a request fails">
        <P>
          In <A href={chapterHref("fetching")}>Loading data</A> and <A href={chapterHref("sending")}>Sending data</A>,
          a failed request put a message in <C>error</C>, and that was the end of it. On a real network, many failures
          last a moment: a phone between two masts, a server restarting, too many people at once. Trying again a second
          later often works.
        </P>
        <P>Not every failure is like that, so the first step is telling them apart:</P>
        <Table
          head={["What happens", "You see", "Worth trying again?"]}
          rows={[
            ["No answer at all: no connection, or it dropped", <>an error from the browser, such as <C key="a">Failed to fetch</C></>, "Yes"],
            ["The server is busy, or asks you to slow down", <><C key="a">503</C>, <C key="b">429</C>, <C key="c">502</C>, <C key="d">504</C>, <C key="e">408</C></>, "Yes, after a wait"],
            ["The server failed", <C key="a">500</C>, "Often: it may be a moment's trouble"],
            ["The server answered no", <><C key="a">400</C>, <C key="b">403</C>, <C key="c">404</C>, <C key="d">409</C>, <C key="e">422</C></>, "No: the same request gets the same answer"],
          ]}
        />
        <Definition term="Status code">
          The number a server&apos;s answer starts with. 2xx means it worked, 4xx that the request was wrong, so sending
          it again won&apos;t help, and 5xx that the server had a problem, which may pass.
        </Definition>
      </Part>

      <Part id="retries" kind="concept" title="Trying again with retries=">
        <P>
          <C>retries=</C> tells spidder how many more times to try when the network fails or the server answers one of
          the statuses in the first three rows: 408, 429, 500, 502, 503 or 504.
        </P>
        <CodeBlock lang="python" code={`songs, loading, error, reload = fetch("/api/songs", retries=3)`} />
        <P>
          That is up to four tries in all. Between them, spidder waits, and each wait is twice the one before: 0.5
          seconds, then 1, then 2. With a server that is busy twice, a load goes like this:
        </P>
        <Timeline
          steps={[
            { label: "Try 1", body: <>The server answers 503 Service Unavailable. spidder waits half a second.</> },
            { label: "Try 2", body: <>503 again. spidder waits 1 second.</> },
            { label: "Try 3", body: <>200 OK. <C>songs</C> holds the answer and <C>loading</C> goes to False.</> },
          ]}
        />
        <Definition term="Exponential backoff">
          Waiting twice as long after each failure. A busy server gets room to recover, and when many people&apos;s apps
          are retrying at once, their requests spread out instead of arriving together.
        </Definition>
        <List>
          <li>
            <Strong>A server can say how long to wait.</Strong> If its answer has a <C>Retry-After</C> header in seconds,
            spidder waits that long instead, up to 30 seconds.
          </li>
          <li>
            <Strong>Nothing changes on the page while it waits.</Strong> <C>loading</C> stays True from the first try to
            the last, and <C>error</C> stays <C>None</C>. Only when the tries run out does <C>error</C> hold the last
            one&apos;s message.
          </li>
          <li>
            <Strong>An answer is an answer.</Strong> A 404 or a 409 comes back at once, with no retry: trying again
            would get the same reply.
          </li>
          <li>
            <Strong>Leaving stops it.</Strong> If the component leaves the page during a wait, the retries stop with it.
          </li>
        </List>
        <P>
          <C>retries=</C> is a whole number from 0 to 10, and <C>post</C>, <C>put</C>, <C>patch</C> and <C>delete</C>{" "}
          take it too. That needs care.
        </P>
        <H3>Which requests are safe to send twice</H3>
        <P>
          A failure without an answer doesn&apos;t tell you whether the server got the request. The connection may have
          dropped on the way back, after the server did the work. Trying again then sends it twice.
        </P>
        <Definition term="Idempotent">
          A request that leaves the server the same whether it arrives once or twice. Setting a star to on is: the second
          time, it is on already. Placing an order isn&apos;t: the second time, there are two orders.
        </Definition>
        <Table
          head={["Request", "Sent twice", "retries="]}
          rows={[
            [<C key="a">fetch</C>, "reads twice, changes nothing", "Safe"],
            [<><C key="a">put</C>: set the star to on</>, "sets it on twice", "Safe"],
            [<><C key="a">delete</C> a song</>, "the second finds it gone, with a 404", "Safe, if a 404 is fine"],
            [<><C key="a">patch</C>: set the title</>, "sets it twice", "Safe"],
            [<><C key="a">patch</C>: add 1 to a count</>, "adds 2", "Not safe"],
            [<><C key="a">post</C>: place an order, send a message</>, "two orders, two messages", "Not safe, unless the server spots repeats"],
          ]}
        />
        <Callout kind="warning" title="post and retries">
          Give <C>post</C> retries only when a repeat does no harm. Servers that take payments avoid it with an{" "}
          <Strong>idempotency key</Strong>: the app sends a random id in a header, and the server ignores a second request
          with the same id.
        </Callout>
      </Part>

      <Part id="optimistic" kind="concept" title="Showing a change before the answer">
        <P>
          A request takes time, often less than a second, sometimes several. A star that lights up only after the
          server answers feels slow. Most changes succeed, so an app can show the result straight away and undo it in
          the rare case it fails. That is an <Strong>optimistic</Strong> update.
        </P>
        <CodeBlock
          lang="python"
          code={`starred, set_starred = state(False)
star, starring, star_error = put("/api/songs/2/star", optimistic=lambda on: set_starred(on))

button("★" if starred else "☆", on_click=lambda: star(not starred), disabled=starring)`}
        />
        <P>
          <C>optimistic=</C> runs as the request goes, and is given the body sent: here <C>True</C> or <C>False</C>. It
          sets state, so the star changes at once. Then one of three things happens:
        </P>
        <Table
          head={["The request", "What optimistic= set"]}
          rows={[
            ["succeeds", "stays: the server agreed"],
            ["fails, after any retries", <>goes back to what it was, and <C key="a">star_error</C> says why</>],
            [<>is cancelled, or its component leaves the page</>, "goes back"],
          ]}
        />
        <P>
          You don&apos;t write the undo. While <C>optimistic=</C> runs, spidder notes every value it sets and what each
          held before, and puts them back on failure.
        </P>
        <H3>Only what nothing has changed since</H3>
        <P>
          A value goes back only if it still holds what <C>optimistic=</C> gave it. Say a reload answers while the star
          is still being saved, and sets <C>starred</C> from the server. If the save then fails, putting back the old
          value would throw away the newer one. spidder sees that <C>starred</C> has changed since and leaves it.
        </P>
        <List>
          <li>
            <Strong>Show the error.</Strong> A change that springs back with no word looks like a bug. Put{" "}
            <C>star_error</C> next to it.
          </li>
          <li>
            <Strong>Disable the control while it saves.</Strong> A sending function ignores calls while its request is
            out, so a second click would do nothing. <C>disabled=starring</C> shows that.
          </li>
          <li>
            <Strong>Only what you can predict.</Strong> A star or a removal you can show in advance. A new row&apos;s id,
            or a total the server works out, you can&apos;t: wait for those.
          </li>
        </List>
      </Part>

      <Part id="build" kind="build" title="Build a playlist that survives a bad network">
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="playlist.py" code={playlist.python} />
          <List>
            <li>
              <C>Playlist</C> fetches the songs with <C>retries=3</C>. Its status line tells loading for the first time
              from refreshing a list already shown: <C>fetch</C> keeps the last answer while it fetches again, so the
              list stays on the page.
            </li>
            <li>
              Each row is a <C>SongRow</C>, with its own <C>put</C> and <C>delete</C>: each row sends to its own URL.
            </li>
            <li>
              <C>state(song[&quot;starred&quot;])</C> starts the star from the server&apos;s value. The optimistic star
              sets it; removing sets <C>gone</C>, which hides the row until the reload leaves it out.
            </li>
            <li>
              <C>problem</C> is the error of either request. It replaces the artist, in amber, so it shows on the row it
              is about.
            </li>
          </List>
        </Step>
        <Step n={2} title="Run it">
          <P>
            Below the demo is a stand-in server, running in your browser. It answers after 700 ms, and can be set to fail
            the ways a real one does. Try these, and watch its log:
          </P>
          <List>
            <li>
              Set it busy for the next 2 answers and press Reload. The log shows 503, 503, then 200 OK, the second and
              third tries starting half a second and one second after the previous answer. The list never leaves the
              page.
            </li>
            <li>
              Set it busy for 10 and press Reload. After four tries, about 6 seconds, the status says{" "}
              <C>Could not load: 503 Service Unavailable</C>, and the list is still there.
            </li>
            <li>
              Tick Offline and star a song. The star lights at once; four tries fail with no connection, and after about
              4 seconds it goes out, with <C>Not saved: Failed to fetch</C>. Star it again and untick Offline before the
              tries run out: the next try works and the star stays.
            </li>
            <li>
              Tick Refuse the next change and remove a song. It disappears, the server answers 409 Conflict once, with no
              retry, and the song comes back.
            </li>
          </List>
          <StandInApi src="/live/learn/playlist.js" exportName="Playlist" title="playlist.py, compiled and running" network />
        </Step>
        <Step n={3} title="Read its wires">
          <WireMap explain={playlist.explain} />
          <P>
            <C>starring</C>, <C>star_error</C>, <C>removing</C> and <C>remove_error</C> are <Strong>set by a request</Strong>.
            The waits between retries write none of them: the only writes are when a request starts and when it ends,
            so a load that takes four tries writes the page as often as one that takes one.
          </P>
        </Step>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "fetch_optimistic", label: "optimistic= on fetch", file: "fetch_optimistic.py", output: fetchOptimistic },
              { id: "optimistic_call", label: "Calling the setter yourself", file: "optimistic_call.py", output: optimisticCall },
              { id: "retries_many", label: "Too many retries", file: "retries_many.py", output: retriesMany },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>optimistic= on fetch.</Strong> A read changes nothing, so there is nothing to show early. Show the old
            data while it loads instead: <C>fetch</C> keeps it.
          </li>
          <li>
            <Strong>Calling the setter.</Strong> <C>optimistic=set_liked(True)</C> would set it on the spot, as the
            component is built, not when a request goes. Pass a function: <C>optimistic=set_liked</C> or a lambda.
          </li>
          <li>
            <Strong>Retrying forever.</Strong> A server that is down for an hour won&apos;t be fixed by the eleventh try.
            Three is plenty; then show the error and a way to try again, like the Reload button.
          </li>
          <li>
            <Strong>retries= on a post that isn&apos;t safe to repeat.</Strong> The compiler can&apos;t know what your
            server does with a second order. You do.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "With retries=3, the server answers 404 Not Found. How many requests are sent?",
              options: [
                { text: "One", correct: true },
                { text: "Four" },
              ],
              explanation: "404 is an answer: the same request gets the same reply. Only 408, 429, 500, 502, 503, 504 and network failures are tried again.",
            },
            {
              question: "With retries=3 and a server that stays busy, how long does spidder wait in all between tries?",
              options: [
                { text: "1.5 seconds" },
                { text: "3.5 seconds", correct: true },
                { text: "7.5 seconds" },
              ],
              explanation: "Three waits, each twice the last: 0.5 + 1 + 2. A Retry-After header would set them instead.",
            },
            {
              question: "optimistic= set starred to True. A reload then set it to False, and the save failed. What is starred?",
              options: [
                { text: "False, from the reload", correct: true },
                { text: "What it was before the click" },
              ],
              explanation: "A value goes back only while it still holds what optimistic= gave it. The reload's value is newer, so it stays.",
            },
            {
              question: "Which of these is safe to give retries=?",
              options: [
                { text: "post: send a message" },
                { text: "put: set the star to on", correct: true },
                { text: "patch: add 1 to the likes" },
              ],
              explanation: "Setting a value twice leaves it the same. Sending or adding twice doesn't.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A dropped connection, a busy server and a 500 are worth trying again. A 4xx is the server&apos;s answer.</>,
            <><C>retries=3</C> tries up to 3 more times, after 0.5, 1 and 2 seconds or what <C>Retry-After</C> asks. <C>loading</C> stays True meanwhile.</>,
            <>Retry only what is safe to repeat: reads, and changes that set a value. Not a post that creates something.</>,
            <><C>optimistic=</C> shows the change as the request goes. If it fails, is cancelled or its component leaves, each value it set goes back, unless something has changed it since.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
