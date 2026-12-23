import type { ReactNode } from "react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { PagesFrame } from "@/components/learn/PagesFrame";
import { Quiz } from "@/components/learn/Quiz";
import { WireMap } from "@/components/learn/WireMap";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo, readError, readLearnDemo } from "@/lib/demos";
import { type ChapterSlug, chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("pages");

function Ch({ slug, children }: { slug: ChapterSlug; children: ReactNode }) {
  return <A href={chapterHref(slug)}>{children}</A>;
}

export default async function Page() {
  const [first, hello, pages, errors, url, buildOutput, indexHtml, paramName, pageCalled, paramInt, clash] = await Promise.all([
    readLearnDemo("pages_first"),
    readLearnDemo("pages_hello"),
    readLearnDemo("pages"),
    readLearnDemo("pages_errors"),
    readLearnDemo("pages_url"),
    readDemo("public/live/learn/build/pages.txt"),
    readDemo("public/live/learn/build/pages-index.html.txt"),
    readError("route_param_name"),
    readError("route_page_called"),
    readError("route_param_int"),
    readError("route_clash"),
  ]);

  const appSource = pages.python.slice(pages.python.indexOf("@component\ndef App")).trimEnd();
  const personSource = pages.python
    .slice(pages.python.indexOf("@component\ndef Person"), pages.python.indexOf("@component\ndef NewPerson"))
    .trimEnd();
  // The data and the lookup: the first two people, then the helper, as the file has them.
  const top = pages.python.split("\n");
  const firstPeople = top.slice(top.findIndex((l) => l.startsWith("PEOPLE")), top.findIndex((l) => l.includes('"id": "grace"')) + 1);
  const dataSource = [...firstPeople, "    # ... ten more", "]", "", "", pages.python.slice(pages.python.indexOf("def find"), pages.python.indexOf("@component\ndef Home")).trimEnd()].join("\n");
  const searchSource = pages.python
    .slice(pages.python.indexOf("@component\ndef Search"), pages.python.indexOf("@component\ndef NotFound"))
    .trimEnd();
  const navLinkSource = pages.python
    .slice(pages.python.indexOf("@component\ndef NavLink"), pages.python.indexOf("@component\ndef App"))
    .trimEnd();

  return (
    <ChapterLayout
      slug="pages"
      learn={[
        "give an app several pages, each at its own address, with a Router and a table of paths",
        "pass part of the address to a page as a prop, with a <param>",
        "move between pages with links and navigate(), without reloading",
        "read the address as live values with location(), and keep a search in it",
        "know what back, forward and reload do to your pages and their state",
        "put any text in an address, & and / included, with Python's quote() and urlencode()",
        "show an error page, not a broken one, when a page raises",
        "put an app with pages online, at the root of a site or in a folder",
      ]}
    >
      <Part id="addresses" kind="concept" title="One address, one page">
        <P>
          Every app so far has been one screen. Real apps have several: a list of people, one person, a search, a
          settings page. People expect each to have <Strong>its own address</Strong>, so they can bookmark it, share it,
          open it in a new tab, and go back to it with the back button.
        </P>
        <H3>The parts of an address</H3>
        <Table
          head={["Part", "In your-site.com/people/ada?tab=notes#bio", "Used for"]}
          rows={[
            ["Path", <C key="a">/people/ada</C>, "which page, and which thing on it"],
            ["Query string", <C key="a">?tab=notes</C>, "settings for the page, such as a search or a filter"],
            ["Hash", <C key="a">#bio</C>, "a place on the page to scroll to"],
          ]}
        />
        <H3>Two ways to change page</H3>
        <P>
          A plain website changes page by asking the server for a new document. The browser throws the old page away,
          downloads the new one and builds it from nothing. Anything the old page held, such as a half-typed form or a
          count, is gone.
        </P>
        <P>
          An app can do better. The page loads once. When you follow a link, the app changes the address bar itself, with
          the browser&apos;s <Strong>History API</Strong>, and swaps one page component for another. Nothing is
          downloaded, nothing flashes, and the parts the two pages share, such as the navigation bar, aren&apos;t
          touched. Back and forward still work, because each change of address is recorded in the browser&apos;s
          history like a real visit.
        </P>
        <Definition term="Client-side routing">
          Showing the page for the address in the browser, without asking the server for a new document. The part that
          picks the page is the <Strong>router</Strong>.
        </Definition>
        <P>
          In spidder the router is <C>Router</C>. You give it a table: for each path, the component that draws it. The
          compiler checks the table, and the runtime does the rest: it reads the address, shows the right page, takes
          over the clicks on your own links, and keeps the back button working.
        </P>
      </Part>

      <Part id="first" kind="build" title="Your first router: two pages">
        <P>
          Start with the smallest app that has pages: a Home page and an About page, and a link to each.
        </P>
        <Step n={1} title="Write the pages">
          <P>
            A page is an <Strong>ordinary component</Strong>. Nothing about it says &quot;page&quot;. These two are as
            plain as components get:
          </P>
          <CodeBlock
            lang="python"
            title="pages_first.py"
            code={first.python.slice(0, first.python.indexOf("@component\ndef App")).trimEnd()}
          />
        </Step>
        <Step n={2} title="Add links and a Router">
          <CodeBlock lang="python" title="pages_first.py" code={first.python.slice(first.python.indexOf("@component\ndef App")).trimEnd()} />
          <P>Two new things, and that is all a router needs:</P>
          <List ordered>
            <li>
              <Strong>Links</Strong> are the plain <C>a(...)</C> you already know. <C>href=&quot;/about&quot;</C> is the
              address of the About page.
            </li>
            <li>
              <C>Router(...)</C> takes a <Strong>dict</Strong>: each key is a path, each value the component to show for
              it. Read <C>{"{"}&quot;/&quot;: Home, &quot;/about&quot;: About{"}"}</C> as &quot;at <C>/</C> show{" "}
              <C>Home</C>, at <C>/about</C> show <C>About</C>&quot;.
            </li>
          </List>
          <P>
            The <C>nav</C> is outside the <C>Router</C>, so it is always there. Only the part where the <C>Router</C>{" "}
            sits changes from page to page.
          </P>
          <Callout kind="warning" title="Home, not Home()">
            Write the page&apos;s name, without brackets. <C>Home()</C> would build the page once, straight away. The
            router needs to build it itself, when its path is visited.
          </Callout>
        </Step>
        <Step n={3} title="Run it">
          <P>
            The demos in this chapter run in a frame with a browser&apos;s controls around it: back, forward, reload, and
            an address bar you can type in. Under the frame, the counts show what each change of address did to the page,
            measured as it happens, and the history lists every visit.
          </P>
          <PagesFrame app="pages_first" title="pages_first.py, running in its own page" height={220} />
          <List ordered>
            <li>
              Click <Strong>About</Strong>. The address becomes <C>/about</C>, the heading changes, and the history
              shows a <Strong>push</Strong>: a new visit. The page didn&apos;t reload: only the part under the links was
              swapped.
            </li>
            <li>
              Press <Strong>←</Strong>. You are back on Home, and <C>/</C> is in the address.
            </li>
            <li>
              Type <C>/contact</C> in the address bar and press Enter. The links show, but below them is nothing: no
              page in the table has that path.
            </li>
          </List>
        </Step>
        <Step n={4} title="A page for every other address">
          <P>
            An address that matches nothing shows nothing. Give the router a page for those with <C>not_found=</C>:
          </P>
          <CodeBlock
            lang="python"
            code={`Router({"/": Home, "/about": About}, not_found=NotFound)`}
          />
          <P>
            <C>NotFound</C> is another ordinary component, one that takes no props. The next example has one.
          </P>
        </Step>
      </Part>

      <Part id="params" kind="build" title="A page that reads the address">
        <P>
          Often many addresses show the same page with different content: <C>/hello/Ada</C>, <C>/hello/Grace</C>,{" "}
          <C>/hello/Alan</C>. You don&apos;t write a page for each. You write one, and let the address fill in the part
          that changes.
        </P>
        <Step n={1} title="A page with a prop">
          <CodeBlock
            lang="python"
            title="pages_hello.py"
            code={hello.python
              .slice(hello.python.indexOf("@component\ndef Hello"), hello.python.indexOf("@component\ndef NotFound"))
              .trimEnd()}
          />
          <P>
            <C>Hello</C> is a component with a <C>name</C> prop, like the props in{" "}
            <Ch slug="props">Components and props</Ch>. It doesn&apos;t know it is a page.
          </P>
        </Step>
        <Step n={2} title="A param in the path">
          <CodeBlock
            lang="python"
            code={`Router({"/": Home, "/hello/<name>": Hello}, not_found=NotFound)`}
          />
          <P>
            <C>&lt;name&gt;</C> in angle brackets is a <Strong>param</Strong>: a part of the path that can be anything.
            When the address is <C>/hello/Ada</C>, the router shows <C>Hello</C> and gives it <C>name=&quot;Ada&quot;</C>.
            The param&apos;s name must be the prop&apos;s name, and the compiler checks that it is.
          </P>
          <Table
            head={["Address", "Shows"]}
            rows={[
              [<C key="a">/</C>, <C key="b">Home()</C>],
              [<C key="a">/hello/Ada</C>, <C key="b">Hello(name=&quot;Ada&quot;)</C>],
              [<C key="a">/hello/Grace</C>, <C key="b">Hello(name=&quot;Grace&quot;)</C>],
              [<C key="a">/hello</C>, <><C key="b">NotFound()</C>: the path needs a name after it</>],
              [<C key="a">/hello/Ada/Lovelace</C>, <><C key="b">NotFound()</C>: one part too many</>],
            ]}
          />
        </Step>
        <Step n={3} title="Run it">
          <PagesFrame app="pages_hello" title="pages_hello.py, running in its own page" height={220} />
          <List ordered>
            <li>
              Click <Strong>Ada</Strong>. The page is built: look at <Strong>built</Strong> under the frame.
            </li>
            <li>
              Now click <Strong>Grace</Strong>. Nothing is built or removed: <Strong>2</Strong> texts are written, the
              heading and the line under it. Both addresses show the same page, <C>Hello</C>, so the router keeps it and
              only changes its <C>name</C>.
            </li>
            <li>
              Type <C>/hello/your-name</C> in the address bar. Then try <C>/hello</C> and <C>/nope</C>, which show{" "}
              <C>NotFound</C>.
            </li>
          </List>
        </Step>
        <Step n={4} title="Read its wires">
          <WireMap explain={hello.explain} />
          <P>
            The router is a wire like any other. <Strong>The URL&apos;s path</Strong> decides which page shows, and
            feeds <C>name</C> while <C>/hello/&lt;name&gt;</C> is the page shown. <C>name</C> has two wires: those are
            the two texts you saw written.
          </P>
        </Step>
      </Part>

      <Part id="build" kind="build" title="Put it together: a team directory">
        <P>
          Now a fuller app, with the things real apps need: a list that links to a page for each item, a fixed path
          beside a param, a search, and a nav bar that marks the current page. The rest of the chapter explains each
          part of it.
        </P>
        <Step n={1} title="The data and the person page">
          <P>
            The app&apos;s data is a constant list of twelve people, and a helper finds one by id, or gives{" "}
            <C>None</C>:
          </P>
          <CodeBlock lang="python" title="pages.py" code={dataSource} />
          <P>
            Here is the person page. It takes the person&apos;s <C>id</C> as a prop, and looks them up:
          </P>
          <CodeBlock lang="python" title="pages.py" code={personSource} />
          <P>
            The &quot;Next person&quot; link goes to the next person&apos;s page, and &quot;Back to everyone&quot; uses{" "}
            <C>navigate</C>, which changes page from code. <C>waves</C> is there to show you something below: watch what
            happens to it when you move from one person to the next.
          </P>
        </Step>
        <Step n={2} title="The table">
          <P>
            As in the first example, a navigation bar sits above the <C>Router</C>, and the table has a param, as in the
            second:
          </P>
          <CodeBlock lang="python" title="pages.py" code={appSource} />
          <Table
            head={["Path in the table", "Shows", "With"]}
            rows={[
              [<C key="a">&quot;/&quot;</C>, <C key="b">Home</C>, "no props"],
              [<C key="a">&quot;/people&quot;</C>, <C key="b">People</C>, "no props"],
              [<C key="a">&quot;/people/&lt;id&gt;&quot;</C>, <C key="b">Person</C>, <><C key="c">id</C>, from the address: <C key="d">/people/ada</C> gives <C key="e">id=&quot;ada&quot;</C></>],
              [<C key="a">&quot;/people/new&quot;</C>, <C key="b">NewPerson</C>, "no props"],
              [<C key="a">&quot;/search&quot;</C>, <C key="b">Search</C>, <>no props; it reads <C key="c">?q=</C> itself</>],
              [<><C key="a">not_found=</C></>, <C key="b">NotFound</C>, "any other path"],
            ]}
          />
          <P>
            Each page is written by name, <C>Person</C>, not called, <C>Person()</C>. The router calls it when its path
            is visited, with the props the path gives.
          </P>
        </Step>
        <Step n={3} title="Run it">
          <P>
            The same frame as before, around the whole directory.
          </P>
          <PagesFrame app="pages" title="pages.py, running in its own page" />
          <P>Try these, in order, and watch the address, the counts and the history:</P>
          <List ordered>
            <li>
              Click <Strong>People</Strong>, then <Strong>Ada Lovelace</Strong>. Each is a <Strong>push</Strong>: a new
              visit. The whole page under the bar is built new each time, and the old one removed.
            </li>
            <li>
              Click <Strong>Wave</Strong> twice, then <Strong>Next person</Strong>. The address changes, but nothing is
              built or removed: a few texts are written. And the wave count is still 2. Why is the subject of{" "}
              <A href="#same-page">a section below</A>.
            </li>
            <li>
              Press the frame&apos;s <Strong>Back</Strong> button twice. You return to Ada, then to the list, at the
              place you had scrolled to.
            </li>
            <li>
              Open <Strong>Search</Strong> and type <C>Gr</C>. Each letter <Strong>replaces</Strong> the visit instead
              of adding one, so the history doesn&apos;t grow. Then press Reload: the search is still there, because it
              is in the address.
            </li>
            <li>
              Type <C>/people/new</C> in the address bar and press Enter, then <C>/people/nobody</C>, then{" "}
              <C>/nowhere</C>. Typing an address loads the app afresh, as a browser does.
            </li>
          </List>
        </Step>
        <Step n={4} title="Read its wires">
          <P>
            <C>spidder explain</C> shows the router as a wire, like any other live value: the URL&apos;s path decides
            which page shows, and feeds the <C>id</C> prop while <C>/people/&lt;id&gt;</C> is the page shown.
          </P>
          <WireMap explain={pages.explain} />
        </Step>
      </Part>

      <Part id="matching" kind="concept" title="How a path finds its page">
        <P>
          The router splits the path at each <C>/</C>, ignoring empty parts, and compares the parts with each path in
          the table. A part written <C>&lt;name&gt;</C> is a <Strong>param</Strong>: it matches any one part, and gives
          it to the page as the prop of that name. Everything else must match exactly.
        </P>
        <Table
          head={["Address", "Page", "Why"]}
          rows={[
            [<C key="a">/</C>, <C key="b">Home</C>, "no parts, like the path \"/\""],
            [<C key="a">/people</C>, <C key="b">People</C>, "an exact match"],
            [<C key="a">/people/</C>, <C key="b">People</C>, "a slash at the end is an empty part, and empty parts are ignored"],
            [<C key="a">/people/ada</C>, <C key="b">Person(id=&quot;ada&quot;)</C>, <><C key="c">ada</C> fills <C key="d">&lt;id&gt;</C></>],
            [<C key="a">/people/new</C>, <C key="b">NewPerson</C>, "fixed text wins over a param, wherever it is in the table"],
            [<C key="a">/people/Ada%20L</C>, <C key="b">Person(id=&quot;Ada L&quot;)</C>, <>each part is decoded, so <C key="c">%20</C> becomes a space</>],
            [<C key="a">/people/ada/notes</C>, <C key="b">NotFound</C>, "three parts, and no path in the table has three"],
            [<C key="a">/search?q=Gr</C>, <C key="b">Search</C>, "the query string isn't part of the match"],
            [<C key="a">/nowhere</C>, <C key="b">NotFound</C>, <>nothing matches, so <C key="c">not_found=</C> shows. Without it, nothing would</>],
          ]}
        />
        <H3>The most specific path wins</H3>
        <P>
          <C>/people/new</C> matches both <C>&quot;/people/new&quot;</C> and <C>&quot;/people/&lt;id&gt;&quot;</C>. The
          router compares them part by part, from the left, and a fixed part beats a param. So you never have to worry
          about the order of the table, and <C>new</C> can&apos;t be mistaken for someone&apos;s id. Two paths that
          would always tie, such as <C>/people/&lt;id&gt;</C> and <C>/people/&lt;name&gt;</C>, are a compile error.
        </P>
        <H3>More than one param</H3>
        <CodeBlock
          lang="python"
          code={`@component
def Post(user: str, post: str):
    return h1(f"{post}, by {user}")


Router({"/people/<user>/posts/<post>": Post})   # /people/ada/posts/notes`}
        />
        <H3>A param is always a string</H3>
        <P>
          An address is text, so a param is a <C>str</C>, and the page must declare it as one, or not give it a type at
          all. For a number, convert it inside the page, and check first, because anyone can type any address:
        </P>
        <CodeBlock lang="python" code={`n = int(id) if id.isdigit() else 0`} />
        <P>
          A bare <C>int(id)</C> raises a <C>ValueError</C> at <C>/people/abc</C>, as in Python. The router can show an
          error page then: see <A href="#errors">When a page raises an error</A>. But where you can, keep ids as text,
          as this app does: an id no one has gives &quot;No one called nobody&quot;, not an error.
        </P>
        <Callout kind="note" title="Checked when you compile">
          Each page in the table must be a component; each param must be one of its props, of type <C>str</C> or
          untyped; every prop the page needs without a default must come from its path; and the <C>not_found=</C> page
          must need no props. A mistake in the table is a compile error at its line, before anything runs. You&apos;ll
          see four of them <A href="#mistakes">at the end</A>.
        </Callout>
      </Part>

      <Part id="links" kind="concept" title="Links that don't reload">
        <P>
          You don&apos;t write anything special for links. <C>a(&quot;People&quot;, href=&quot;/people&quot;)</C> is an
          ordinary link: it works with a middle click, shows its address when you hover, and screen readers announce it
          as a link. As soon as the app has a <C>Router</C>, the runtime listens for clicks on the page, and when one is
          on a link to a page of the app, it changes the page in place.
        </P>
        <Timeline
          steps={[
            { label: "You click People", body: <>The runtime sees a left click on a link to <C>/people</C>, on this site, inside the app.</> },
            { label: "It stops the reload", body: <>It cancels the browser&apos;s own handling, so no new document is requested.</> },
            { label: "It records a visit", body: <>It notes where the current page is scrolled, then <C>history.pushState</C> puts <C>/people</C> in the address bar as a new visit.</> },
            { label: "The path changes", body: <>The path is a live value, like state. Its wire to the <C>Router</C> runs.</> },
            { label: "The page changes", body: <>The router removes the old page, stops its timers and requests, builds <C>People</C>, and scrolls to the top.</> },
          ]}
        />
        <H3>Links left to the browser</H3>
        <P>
          A link the person means to open somewhere else is left alone, so it behaves exactly as it always does:
        </P>
        <Table
          head={["Link", "Why it is left alone"]}
          rows={[
            ["Clicked with Ctrl, Cmd, Shift or Alt, or the middle button", "a new tab or window, or a download"],
            [<><C key="a">target=&quot;_blank&quot;</C>, or any target but <C key="b">_self</C></>, "it opens elsewhere"],
            [<><C key="a">download</C>, or <C key="b">rel=&quot;external&quot;</C></>, "the link says it isn't a page of the app"],
            ["To another site", <>such as <C key="a">https://github.com/...</C> in the demo&apos;s bar</>],
            ["Outside the app's folder", <>for an app served from <C key="a">/myapp/</C>, a link to <C key="b">/blog</C></>],
            [<>To a <C key="a">#section</C> of the page shown</>, "the browser scrolls to it"],
          ]}
        />
        <P>
          A link to the page already shown adds no visit: it scrolls to the top, or to its <C>#section</C>.
        </P>
        <H3>navigate: changing page from code</H3>
        <P>
          Some changes of page aren&apos;t links: after saving a form, after signing out, or when a button reads better
          than a link. <C>navigate(&quot;/people&quot;)</C> does from an event handler what a click on a link does:
        </P>
        <CodeBlock lang="python" code={`button("Save", on_click=lambda: navigate("/people"))`} />
        <P>
          Prefer a link when the thing <Strong>is</Strong> a link, something a person might open in a new tab or copy.
          Use <C>navigate</C> after an action. A path starting with <C>/</C> is a page of the app; a path such as{" "}
          <C>&quot;?q=ada&quot;</C> is resolved against the current address, as in a link; and a full address on
          another site is opened the ordinary way, as a new document.
        </P>
      </Part>

      <Part id="same-page" kind="concept" title="Same page, new params">
        <P>
          In the demo, <Strong>Next person</Strong> moved from <C>/people/ada</C> to <C>/people/grace</C>, and nothing
          was built or removed. Both addresses show the same page, <C>Person</C>, so the router keeps it, and only
          changes its <C>id</C>. The <C>id</C> prop is a live value, so its wires run: in the wire map above, those are
          the heading, the role and the next link, through the computed <C>person</C>.
        </P>
        <Table
          head={["Move", "What happens"]}
          rows={[
            [<><C key="a">/people</C> → <C key="b">/people/ada</C></>, <>a different page: <C key="c">People</C> is removed, its effects stopped, and <C key="d">Person</C> built</>],
            [<><C key="a">/people/ada</C> → <C key="b">/people/grace</C></>, <>the same page, new param: only what reads <C key="c">id</C> is written</>],
            [<><C key="a">/search?q=G</C> → <C key="b">/search?q=Gr</C></>, <>the same page, and the path hasn&apos;t changed: only what reads the query is written</>],
          ]}
        />
        <P>
          That is why it is fast: a page with a long list that only changes its title is two writes, not a rebuild. It
          is the same rule as everywhere in spidder: a component is built once, and its live values are wired to the
          places that read them (<Ch slug="built-once">Built once, never re-rendered</Ch>).
        </P>
        <H3>The catch: state is kept too</H3>
        <P>
          The page isn&apos;t built again, so its state isn&apos;t created again. That is why Ada&apos;s two waves
          showed up on Grace&apos;s page. Whether that is right depends on what the state is for:
        </P>
        <List>
          <li>
            State about <Strong>the page</Strong>, such as an open tab or a sort order, should usually stay. Keeping it
            is what you want.
          </li>
          <li>
            State about <Strong>the person</Strong> must be kept per person. Keep it by id, so each person&apos;s count
            is their own:
          </li>
        </List>
        <CodeBlock
          lang="python"
          code={`@component
def Person(id: str):
    # Every wave, as the id it was for: the count is this person's.
    waved, set_waved = state([])
    count = len([who for who in waved if who == id])
    return button(f"Wave ({count})", on_click=lambda: set_waved(waved + [id]))`}
        />
        <P>
          Data that comes from a server is per person already: a <C>fetch</C> whose URL reads <C>id</C> fetches again
          when <C>id</C> changes (<Ch slug="fetching">Fetching data</Ch>).
        </P>
      </Part>

      <Part id="location" kind="concept" title="The address as live values">
        <P>
          Any component, inside the router or outside it, can read the address with <C>location()</C>. It gives two
          live values: the path within the app, and the query string as a dict.
        </P>
        <CodeBlock lang="python" code={`path, query = location()          # "/search", {"q": "Gr"}`} />
        <Table
          head={["Name", "Is", "For /search?q=Gr&sort=name"]}
          rows={[
            [<C key="a">path</C>, "the path, without the app's folder", <C key="b">&quot;/search&quot;</C>],
            [<C key="a">query</C>, "the query string, as a dict of strings", <C key="b">{"{"}&quot;q&quot;: &quot;Gr&quot;, &quot;sort&quot;: &quot;name&quot;{"}"}</C>],
          ]}
        />
        <P>
          Both change whenever the address does: a link, <C>navigate</C>, or the back button. Read one with{" "}
          <C>_</C> for the other when you need only one. A key given twice, <C>?tag=a&amp;tag=b</C>, gives its first
          value. Use <C>query.get(&quot;q&quot;, &quot;&quot;)</C>, since a key may not be there at all.
        </P>
        <H3>A link that knows it is the current page</H3>
        <CodeBlock lang="python" code={navLinkSource} />
        <P>
          <C>here</C> is computed from <C>path</C>, so it is worked out again on every change of address, and only the
          link&apos;s class is written. <C>People</C> stays marked on <C>/people/ada</C> because of the{" "}
          <C>startswith</C>.
        </P>
        <H3>Naming the tab</H3>
        <CodeBlock
          lang="python"
          code={`@component
def Person(id: str):
    person = find(id)
    page_title(f"{person['name']} · People" if person else "No one · People")
    ...`}
        />
        <P>
          From spidder 0.19.1, <C>page_title</C> names the browser tab while the component is on the page, so a
          bookmark or a list of tabs says which person it is. It reads <C>id</C> through <C>person</C>, so moving to
          the next person renames the tab, as it rewrites the heading. Put one in the layout too, and the page the{" "}
          <C>Router</C> shows wins while it is there: the tab shows the newest title on the page. It goes on a line of
          the component&apos;s body; a handler changes the title by setting the state it reads.
        </P>
        <H3>A search that lives in the address</H3>
        <CodeBlock lang="python" code={searchSource} />
        <P>
          The search box doesn&apos;t keep its text in state: the text is in the address, and the box shows it. Typing
          calls <C>navigate(&quot;?&quot; + urlencode({"{"}&quot;q&quot;: text{"}"}), replace=True)</C>, which puts the
          new text in the address, and <C>q</C>, <C>found</C> and the list follow. (<C>urlencode</C> makes the text
          safe to put in an address; it is the <A href="#url">next part</A>.) Keeping it there costs nothing and gives three things state
          can&apos;t:
        </P>
        <List>
          <li>The search survives a reload.</li>
          <li>You can copy the address and send someone the same results.</li>
          <li>Back after opening a result returns to the results.</li>
        </List>
        <P>
          <C>replace=True</C> changes the address without adding a visit. Without it, typing &quot;Grace&quot; would add
          five visits, and Back would remove one letter at a time.
        </P>
      </Part>

      <Part id="url" kind="build" title="Text in an address">
        <P>
          An address is text, but not any text. A few characters have jobs in it: <C>/</C> divides the path,{" "}
          <C>?</C> starts the query, <C>&amp;</C> divides it, <C>#</C> ends it, and <C>+</C> stands for a space. Put
          someone&apos;s text in an address as it is, and those characters do their jobs instead of being text:
        </P>
        <Table
          head={["You build", "You meant", "The browser reads"]}
          rows={[
            [<C key="a">&quot;?q=&quot; + &quot;R&amp;D&quot;</C>, <><C key="b">q</C> is <C key="c">&quot;R&amp;D&quot;</C></>, <><C key="d">q</C> is <C key="e">&quot;R&quot;</C>, and an empty key <C key="f">D</C></>],
            [<C key="a">&quot;?q=&quot; + &quot;1+1&quot;</C>, <><C key="b">q</C> is <C key="c">&quot;1+1&quot;</C></>, <><C key="d">q</C> is <C key="e">&quot;1 1&quot;</C></>],
            [<C key="a">&quot;/tags/&quot; + &quot;UI/UX&quot;</C>, "one tag, UI/UX", <>two parts of the path, <C key="b">UI</C> and <C key="c">UX</C>, which no page matches</>],
          ]}
        />
        <Definition term="Encoding">
          Writing each character that has a job in an address as <C>%</C> and two hex digits, so it is read as text:{" "}
          <C>&amp;</C> is <C>%26</C>, <C>/</C> is <C>%2F</C>, a space is <C>%20</C> or <C>+</C>. The browser and the
          router decode it, so the page gets the text back as it was.
        </Definition>
        <P>
          You don&apos;t encode by hand. spidder compiles Python&apos;s own functions for it, from{" "}
          <C>urllib.parse</C>, and they give the same answers as in Python:
        </P>
        <Table
          head={["Function", "Use it for", "Example"]}
          rows={[
            [<C key="a">urlencode(dict)</C>, "a whole query string", <><C key="b">urlencode({"{"}&quot;q&quot;: &quot;R&amp;D&quot;{"}"})</C> is <C key="c">q=R%26D</C></>],
            [<C key="a">quote(text, safe=&quot;&quot;)</C>, "one part of a path, such as a name", <><C key="b">quote(&quot;UI/UX&quot;, safe=&quot;&quot;)</C> is <C key="c">UI%2FUX</C></>],
            [<C key="a">quote_plus(text)</C>, "one value you add to a query yourself", <><C key="b">quote_plus(&quot;a b&quot;)</C> is <C key="c">a+b</C></>],
          ]}
        />
        <Step n={1} title="Write it">
          <CodeBlock lang="python" title="pages_url.py" code={url.python} />
          <List>
            <li>
              <C>from urllib.parse import quote, urlencode</C> is an ordinary Python import, as in{" "}
              <A href={chapterHref("standard-library")}>Python&apos;s standard library</A>; <C>import urllib.parse</C>, then{" "}
              <C>urllib.parse.quote(...)</C>, works too. Nothing is installed.
            </li>
            <li>
              <C>tag_path</C> is a helper, as in <A href={chapterHref("python")}>Everyday Python</A>. It passes{" "}
              <C>safe=&quot;&quot;</C> because <C>quote</C> leaves <C>/</C> alone by default, as in Python, and here a{" "}
              <C>/</C> must be part of the tag.
            </li>
            <li>
              <C>Tag</C> just shows <C>name</C>: the router has decoded it already. <C>Search</C> reads{" "}
              <C>query.get(&quot;q&quot;, &quot;&quot;)</C>, also decoded.
            </li>
          </List>
        </Step>
        <Step n={2} title="Try it">
          <PagesFrame app="pages_url" title="pages_url.py, running in its own page" height={340} />
          <List ordered>
            <li>
              Look at the grey addresses beside the tags: <C>C%2B%2B</C>, <C>R%26D</C>, <C>UI%2FUX</C>. That is what{" "}
              <C>quote</C> made.
            </li>
            <li>
              Click <Strong>UI/UX</Strong>. The address bar shows <C>/tags/UI%2FUX</C>, and the page says{" "}
              <C>name=&apos;UI/UX&apos;</C>: one param, decoded. Go back, and try <Strong>Q&amp;A #1</Strong> and{" "}
              <Strong>Zoë</Strong>.
            </li>
            <li>
              Go back and click <Strong>UI/UX, as typed</Strong>. Its address is <C>/tags/UI/UX</C>, three parts, so no
              path matches and you get <C>NotFound</C>. That is what encoding prevents.
            </li>
            <li>
              Open <Strong>Search</Strong> and type <C>R&amp;D</C>. The address becomes <C>?q=R%26D</C>, and{" "}
              <C>q</C> is <C>&apos;R&amp;D&apos;</C>: one value. Try <C>1+1</C> and <C>#1</C> too.
            </li>
          </List>
        </Step>
        <Callout kind="tip" title="When to reach for it">
          Any time text you didn&apos;t write yourself goes into an address: something typed, a name from your data, an
          id from a server. Fixed paths such as <C>&quot;/people&quot;</C>, and ids you know are letters and digits,
          don&apos;t need it.
        </Callout>
      </Part>

      <Part id="history" kind="concept" title="Back, forward, scroll and reload">
        <H3>Push and replace</H3>
        <P>
          The browser keeps a list of visits for the tab. A link or <C>navigate(&quot;/x&quot;)</C>{" "}
          <Strong>pushes</Strong> a visit: anything after the current one is dropped, the new one is added, and Back
          returns to the one before. <C>navigate(..., replace=True)</C> <Strong>replaces</Strong> the current visit,
          so the list stays the same length. The demo&apos;s history panel shows both.
        </P>
        <H3>Back and forward</H3>
        <P>
          When the person presses Back, the browser changes the address and tells the page. The path and query change,
          and the router shows the page for the new address, rebuilt if it is a different page. The page is built from
          the address alone, so state the old page held is not brought back: Back from Grace to the list builds a new
          list.
        </P>
        <H3>Scroll positions</H3>
        <P>
          Before each change of page, the runtime notes how far the page is scrolled, for that visit. Going back or
          forward to a visit scrolls to where it was, once its page is built. A new visit starts at the top, or at its{" "}
          <C>#section</C> if the address has one. The positions are kept for the tab, so after a reload, Back still returns
          to where the earlier pages were.
        </P>
        <H3>Reload</H3>
        <P>
          A reload throws the whole app away, as it always has, and starts it again at the same address. Every state
          starts over: the waves go back to 0. Only what is in the address survives, which is one more reason to put a
          page&apos;s search or filter there.
        </P>
        <Table
          head={["", "Page kept?", "State kept?", "Scroll"]}
          rows={[
            ["A link to another page", "no, built new", "no", "top, or #section"],
            ["A link to the same page, new params", "yes", "yes", "top"],
            [<><C key="a">navigate(..., replace=True)</C> on the same page</>, "yes", "yes", "unchanged"],
            ["Back or forward", "rebuilt if it is another page", "on the same page, yes; else only what the address holds", "where it was"],
            ["Reload, or a typed address", "the whole app starts again", "only what the address holds", "top, or #section"],
          ]}
        />
      </Part>

      <Part id="errors" kind="build" title="When a page raises an error">
        <P>
          Anyone can type any address, and a page that converts a param can fail. <C>int(&quot;ten&quot;)</C> raises a{" "}
          <C>ValueError</C>, in the browser as in Python. Instead of leaving a page half-updated, the router can take
          it away and show a page you wrote for errors.
        </P>
        <Step n={1} title="A page that can fail">
          <CodeBlock
            lang="python"
            title="pages_errors.py"
            code={errors.python
              .slice(errors.python.indexOf("@component\ndef Square"), errors.python.indexOf("@component\ndef NotFound"))
              .trimEnd()}
          />
          <P>
            <C>Square</C> trusts its address. <C>Oops</C> is the error page: a component with one prop,{" "}
            <C>message: str</C>, and nothing else, which the compiler checks.
          </P>
        </Step>
        <Step n={2} title="Give it to the router">
          <CodeBlock
            lang="python"
            code={`Router({"/": Home, "/square/<n>": Square}, not_found=NotFound, error=Oops)`}
          />
          <P>
            <C>not_found=</C> is for an address no path matches. <C>error=</C> is for a page that matched, and then
            raised. Its <C>message</C> is the error&apos;s type and text, as Python would print them.
          </P>
        </Step>
        <Step n={3} title="Run it">
          <PagesFrame app="pages_errors" start="/square/4" title="pages_errors.py, running in its own page" height={260} />
          <List ordered>
            <li>
              Click <Strong>ten</Strong>. <C>Square</C> is kept, as for any new param, and its <C>int(n)</C> raises. The
              router removes it and shows <C>Oops</C>: &quot;ValueError: invalid literal for int() with base 10:
              &apos;ten&apos;&quot;.
            </li>
            <li>
              Click <Strong>12</Strong>. A change of path builds its page afresh, so the app recovers by itself.
            </li>
            <li>
              Press the frame&apos;s Back button. The address that failed fails again, and <C>Oops</C> shows again.
            </li>
            <li>
              Type <C>/square/-3</C> in the address bar: <C>int(&quot;-3&quot;)</C> is -3, as in Python, so it shows 9.
              Then <C>/square/3.5</C>: <C>int()</C> doesn&apos;t take a decimal, so it is the error page. Then{" "}
              <C>/nowhere</C>, which no path matches: that is <C>NotFound</C>, not an error.
            </li>
          </List>
        </Step>
        <H3>What counts as the page&apos;s error</H3>
        <Table
          head={["The error happens", "What you see"]}
          rows={[
            ["While the page is built", <>The error page, in its place</>],
            ["Later, when a param or a state the page reads changes", <>The error page, in its place</>],
            [<>In an event handler, such as <C key="a">on_click</C></>, "The page stays: the click did nothing, and the error is reported"],
            [<>In a timer (<C key="a">every</C>, <C key="b">after</C>) or a <C key="c">then=</C> callback</>, "Not treated as the page's"],
            [<>Anywhere, with no <C key="a">error=</C></>, "Nothing in the page's place, never a page left half-updated"],
          ]}
        />
        <P>
          The same holds outside a router. A computed value whose calculation raises raises again wherever it is read,
          so what shows it keeps its last good text, or stays empty: never a stand-in such as <C>NaN</C>. It recovers
          once the calculation succeeds. Each error is reported once, in the browser&apos;s console.
        </P>
        <H3>While you work</H3>
        <P>
          <C>spidder dev</C> shows the error in a panel over the page as well, as it shows a compile error, with the
          component and the file it came from: &quot;ValueError: invalid literal for int() with base 10: &apos;ten&apos;
          in Square, pages_errors.py&quot;. It doesn&apos;t give the line yet. Your error page is underneath, as the
          people using the app would see it.
        </P>
        <Callout kind="tip" title="An error page is a net, not a check">
          Where you can say what a bad address means, say it in the page: <C>int(n) if n.isdigit() else 0</C>, or a
          message such as &quot;No one called nobody&quot;. The error page is for the failures you didn&apos;t expect.
        </Callout>
      </Part>

      <Part id="online" kind="build" title="Putting it online">
        <H3>Why a host needs telling</H3>
        <P>
          On your computer, <C>spidder dev</C> serves an app with a <C>Router</C> at every path. A static host
          doesn&apos;t. When someone opens <C>your-site.com/people/ada</C> from a bookmark, or reloads it, the browser
          asks the host for <C>/people/ada</C>. There is no such file, only <C>index.html</C>, so the host answers{" "}
          <Strong>404 Not Found</Strong>, and the app never starts.
        </P>
        <P>
          The fix is a <Strong>rewrite</Strong>: a rule that tells the host to answer every path with{" "}
          <C>index.html</C>. The app then starts, reads the address, and shows the right page. Each host writes the rule
          its own way, so <C>spidder build --host</C> writes the one yours reads:
        </P>
        <Table
          head={[<C key="a">--host</C>, "Writes", "For"]}
          rows={[
            [<><C key="a">github</C> (the default)</>, <><C key="b">404.html</C>, the app again</>, "GitHub Pages"],
            [<C key="a">netlify</C>, <><C key="b">_redirects</C>: <C key="c">{"/* /index.html 200"}</C></>, "Netlify"],
            [<C key="a">vercel</C>, <><C key="b">vercel.json</C> with the same rewrite</>, <>Vercel (<C key="c">vercel deploy dist</C>)</>],
            [<C key="a">cloudflare</C>, "nothing", <>Cloudflare Pages, which shows <C key="b">index.html</C> for unknown paths when there is no <C key="c">404.html</C></>],
            [<C key="a">surge</C>, <><C key="b">200.html</C>, the app again</>, "Surge"],
          ]}
        />
        <Callout kind="note" title="GitHub Pages answers 404">
          GitHub Pages has no rewrites. It serves <C>404.html</C> for a missing file, so the app shows, but with the
          status 404: people see the right page, and a search engine sees a missing one.
        </Callout>
        <H3>An app in a folder</H3>
        <P>
          A site isn&apos;t always at the root of its domain. A GitHub Pages project site lives at{" "}
          <C>you.github.io/myapp/</C>. Build it with <C>--base</C>, and keep writing paths as if the app were at the
          root:
        </P>
        <CodeBlock lang="bash" title="Terminal" code={`spidder build --base /myapp/ --host github`} />
        <List>
          <li>
            <C>&quot;/people&quot;</C> in the table, <C>a(href=&quot;/people&quot;)</C> and{" "}
            <C>navigate(&quot;/people&quot;)</C> all mean <C>/myapp/people</C>.
          </li>
          <li>
            <C>location()</C> gives <C>/people</C>, without the folder.
          </li>
          <li>
            Any <C>href</C> or <C>src</C> written <C>/...</C>, such as <C>img(src=&quot;/logo.png&quot;)</C>, gets the
            folder in front. Other addresses are left alone.
          </li>
        </List>
        <P>
          The demo above is built exactly this way, into this site&apos;s <C>/live/learn/pages/</C> folder, with{" "}
          <C>--host cloudflare</C> since it needs no extra file:
        </P>
        <CodeBlock lang="bash" title="spidder build pages.py --base /live/learn/pages/ --host cloudflare" code={buildOutput.trimEnd()} />
        <CodeBlock lang="tsx" title="dist/index.html, built with --no-inline" code={indexHtml.trimEnd()} />
        <P>
          The <C>spidder-base</C> tag tells the runtime its folder, and the page loads its files from the folder, not
          from beside the current address, so it works at <C>/live/learn/pages/people/ada</C> too. The page is shown
          built with <C>--no-inline</C>: as built above, the smaller pages hold their files instead, as the
          build&apos;s last lines say (see <Ch slug="release">shipping it</Ch>). To build the same way every time, put
          both in <C>pyproject.toml</C>:
        </P>
        <CodeBlock
          lang="bash"
          title="pyproject.toml"
          code={`[tool.spidder]
base = "/myapp/"
host = "github"`}
        />
        <H3>
          <C>spidder deploy</C>
        </H3>
        <P>
          From spidder 0.19.0, one command builds the app and puts it online. It takes the options{" "}
          <C>spidder build</C> takes:
        </P>
        <CodeBlock
          lang="bash"
          title="Terminal"
          code={`spidder deploy                    # GitHub Pages
spidder deploy --host netlify     # or vercel, cloudflare, surge
spidder deploy --dry-run          # build, and say what it would do`}
        />
        <List>
          <li>
            <Strong>GitHub Pages</Strong> is a branch of your app&apos;s own repository. spidder commits the build as the
            whole <C>gh-pages</C> branch and pushes it with git, which asks for your password if it needs one. Your own
            branch and files are not touched. The folder comes from the repository: <C>you.github.io/notes/</C> for a
            repository named <C>notes</C>, as if you had built with <C>--base /notes/</C>. The first time, set the
            repository&apos;s Pages source to the <C>gh-pages</C> branch.
          </li>
          <li>
            <Strong>Netlify, Vercel, Cloudflare Pages and Surge</Strong> have their own command-line tools, which you
            install and sign in to once. spidder runs the right one for you, and if it isn&apos;t installed, says how
            to install it.
          </li>
          <li>
            spidder holds no password or token of yours. On GitHub Pages, a deploy that changes nothing pushes
            nothing.
          </li>
        </List>
        <P>
          <A href={chapterHref("deploy")}>Putting it online</A> goes through a deploy step by step, with what each
          command prints.
        </P>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "route_param_name", label: "A param with another name", file: "route_param_name.py", output: paramName },
              { id: "route_page_called", label: "Calling the page", file: "route_page_called.py", output: pageCalled },
              { id: "route_param_int", label: "An int param", file: "route_param_int.py", output: paramInt },
              { id: "route_clash", label: "Two paths that tie", file: "route_clash.py", output: clash },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>A param named differently from the prop.</Strong> <C>&lt;person_id&gt;</C> fills the prop{" "}
            <C>person_id</C>. Name them the same.
          </li>
          <li>
            <Strong>Calling the page.</Strong> <C>Home()</C> would build it once, now. The table wants <C>Home</C>, to
            build when its path is visited.
          </li>
          <li>
            <Strong>An <C>int</C> param.</Strong> The address is text. Declare <C>id: str</C>, and convert inside.
          </li>
          <li>
            <Strong>Forgetting to encode.</Strong> It works until someone types an <C>&amp;</C>, or a name has a{" "}
            <C>/</C>. Build addresses from other people&apos;s text with <C>urlencode</C> or{" "}
            <C>quote(..., safe=&quot;&quot;)</C>.
          </li>
          <li>
            <Strong>Forgetting the host.</Strong> Everything works with <C>spidder dev</C>, and the first reload on the
            real site is a 404. Build with the <C>--host</C> you deploy to, or let <C>spidder deploy</C> do it.
          </li>
          <li>
            <Strong>Expecting state to reset on a new param.</Strong> The page is kept, so its state is too. Keep
            per-item state by id.
          </li>
        </List>
        <Callout kind="note" title="What isn't covered">
          No nested routers, where a page has its own table of sub-pages, and no guards that stop a page from being
          left.
        </Callout>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "The table has \"/people/<id>\": Person and \"/people/new\": NewPerson, in that order. Which page does /people/new show?",
              options: [
                { text: "Person, with id=\"new\": it comes first" },
                { text: "NewPerson: fixed text wins over a param, whatever the order", correct: true },
                { text: "Neither: it is a compile error" },
              ],
              explanation: "The router picks the most specific match. Only two paths that would always tie are an error.",
            },
            {
              question: "You go from /people/ada to /people/grace. What happens to Person?",
              options: [
                { text: "It is removed and built again for Grace" },
                { text: "It is kept: its id changes, and only what reads id is written", correct: true },
                { text: "Nothing: the page still shows Ada until a reload" },
              ],
              explanation: "Same page, new param. That is fast, and it is also why the page's state is kept.",
            },
            {
              question: "A tag is \"UI/UX\". Which link reaches \"/tags/<name>\" with name=\"UI/UX\"?",
              options: [
                { text: "\"/tags/\" + \"UI/UX\"" },
                { text: "\"/tags/\" + quote(\"UI/UX\")" },
                { text: "\"/tags/\" + quote(\"UI/UX\", safe=\"\")", correct: true },
              ],
              explanation: "quote() leaves / alone unless safe=\"\" says otherwise, as in Python, and an unencoded / splits the path in two.",
            },
            {
              question: "Why does the search use navigate(\"?\" + urlencode({\"q\": text}), replace=True)?",
              options: [
                { text: "So the text survives a reload and can be shared, without a visit per letter", correct: true },
                { text: "Because state can't hold text" },
                { text: "Because replace=True is faster than a push" },
              ],
              explanation: "The address holds the search, so it survives a reload and can be sent to someone; urlencode keeps an & or # in the text part of it. Replacing keeps Back from undoing one letter at a time.",
            },
            {
              question: "The app works with spidder dev, but reloading /people/ada on Netlify gives 404. What is missing?",
              options: [
                { text: "A not_found= page" },
                { text: "The rewrite: spidder build --host netlify writes _redirects", correct: true },
                { text: "--base /people/" },
              ],
              explanation: "The host has no file at /people/ada. A rewrite makes it answer every path with index.html, and the app picks the page.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              <C>Router({"{"}&quot;/people/&lt;id&gt;&quot;: Person{"}"}, not_found=NotFound)</C> shows the page for the
              path; a <C>&lt;param&gt;</C> becomes a string prop, and fixed text beats a param.
            </>,
            <>
              Links to your own pages change the page without reloading; <C>navigate(path)</C> does it from code, and{" "}
              <C>replace=True</C> adds no visit.
            </>,
            <>A new param keeps the page and its state, and writes only what reads the param.</>,
            <>
              <C>path, query = location()</C> reads the address as live values: mark the current link, and keep searches
              in the address.
            </>,
            <>
              Back and forward rebuild from the address and restore the scroll; a reload keeps only what the address
              holds.
            </>,
            <>
              Text from people or data goes into an address encoded: <C>urlencode({"{"}&quot;q&quot;: text{"}"})</C> for a
              query, <C>quote(name, safe=&quot;&quot;)</C> for a part of a path. The page gets it back decoded.
            </>,
            <>
              <C>error=Oops</C> shows <C>Oops(message)</C> in place of a page that raised; the next change of path builds
              its page afresh.
            </>,
            <>
              <C>spidder build --host</C> writes the host&apos;s rewrite, and <C>--base</C> serves the app from a folder.
            </>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
