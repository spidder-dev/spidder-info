import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap, Timeline } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { RenameLab } from "@/components/learn/RenameLab";
import { StandInApi } from "@/components/learn/StandInApi";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("fastapi");

const source = (file: string) => readDemo(`spidder/learn/fastapi/${file}`);
const printed = async (name: string) => (await readDemo(`public/live/learn/fastapi/${name}.txt`)).trimEnd();

export default async function Page() {
  const [backend, page, api, untyped, typed] = await Promise.all([
    source("backend/main.py"),
    source("web/app.py"),
    source("web/api.py"),
    source("mistakes/untyped.py"),
    source("mistakes/typed.py"),
  ]);
  const [renamed, current, untypedSays, typedSays, importApi, wrongName, noId] = await Promise.all(
    ["renamed", "current", "untyped", "typed", "import_api", "wrong_name", "no_id"].map(printed),
  );
  // api.py without its header and its two helpers: the types, then the addresses.
  const types = api.slice(api.indexOf("class Book("), api.indexOf("def _part(")).trimEnd();
  const addresses = api.slice(api.indexOf("def add_book_url(")).trimEnd();

  return (
    <ChapterLayout
      slug="fastapi"
      learn={[
        "keep a FastAPI backend and a spidder page in one project, in two folders",
        "write api.py with one command, so your page knows the backend's routes and fields",
        "load and send data with it, and show the backend's own messages when something is wrong",
        "find each line to change when the backend renames a field, and put both parts online",
      ]}
    >
      <Part id="two-programs" kind="concept" title="Two programs, one app">
        <P>
          In <A href={chapterHref("fetching")}>Loading data</A> and <A href={chapterHref("sending")}>Sending data</A> the
          server was a stand-in. In a real app you write the server too. So there are two programs:
        </P>
        <Table
          head={["", "Backend", "Frontend"]}
          rows={[
            ["Written with", "FastAPI", "spidder"],
            ["Runs", "on your server", "in each visitor's browser"],
            ["Its job", "keeps the data, and decides what is allowed", "shows the data, and sends what people ask for"],
          ]}
        />
        <P>
          They only share what goes between them: addresses such as <C>/api/books</C>, and JSON. That is where mistakes
          hide. The backend calls a field <C>copies</C>. If the page asks for <C>copy</C>, both programs are correct
          Python, nothing complains, and the number is missing from the page.
        </P>
        <P>
          But FastAPI knows its own routes and fields, and writes them down at <C>/openapi.json</C>. spidder can read
          that:
        </P>
        <Timeline
          steps={[
            { label: "You write the backend", body: <>Routes and models, as in any FastAPI app. There is nothing about spidder in it.</> },
            { label: "spidder api writes api.py", body: <>One Python file, with a type for each model and a function for each route&apos;s address.</> },
            { label: "Your page imports from api.py", body: <><C>fetch(list_books_url())</C>, where you wrote <C>fetch(&quot;/api/books&quot;)</C> before.</> },
            { label: "The backend changes", body: <>You run <C>spidder api</C> again, and spidder names the lines of your page that no longer fit.</> },
          ]}
        />
        <Definition term="Type">
          What a value looks like: <C>int</C> is a whole number, and <C>Book</C> is a dict with an <C>id</C>, a{" "}
          <C>title</C>, an <C>author</C> and <C>copies</C>. Types help while you write the code. They change nothing when
          it runs.
        </Definition>
      </Part>

      <Part id="build" kind="build" title="Build a small library">
        <P>
          A list of books. People can search it, borrow a book and add one. The backend is about 45 lines and the page is
          about 75.
        </P>
        <Step n={1} title="Make the two folders">
          <CodeBlock
            lang="bash"
            title="Terminal"
            code={`pip install spidder fastapi uvicorn
mkdir library
cd library
mkdir backend
spidder new web`}
          />
          <P>
            <C>spidder new web</C> starts a spidder project in <C>web/</C>, with a small counter as an example. You
            don&apos;t need the counter: delete <C>web/components</C> and <C>web/tests</C>. When you finish this chapter you
            will have these files:
          </P>
          <CodeBlock
            lang="bash"
            title="library/"
            code={`library/
├── backend/
│   └── main.py          # you write this: the FastAPI app
└── web/
    ├── pyproject.toml   # spidder's settings
    ├── api.py           # spidder writes this
    └── app.py           # you write this: the page`}
          />
        </Step>
        <Step n={2} title="Write the backend">
          <CodeBlock lang="python" title="backend/main.py" code={backend} />
          <List>
            <li>
              <C>Book</C> is what the backend sends. <C>NewBook</C> is what it takes: it has no <C>id</C>, because the
              backend chooses that, and <C>copies</C> can be left out, because it has a default.
            </li>
            <li>
              Each route says what it gives: <C>-&gt; list[Book]</C>. Don&apos;t leave that out. It is how{" "}
              <C>spidder api</C> learns what your page will get.
            </li>
            <li>
              The addresses start with <C>/api/</C>, so that they never mix with the addresses of your pages.
            </li>
          </List>
          <P>
            Start it from the <C>library</C> folder, and leave it running:
          </P>
          <CodeBlock lang="bash" title="Terminal 1, in library/" code={`uvicorn backend.main:app --reload --port 8001`} />
          <P>
            Open <C>http://127.0.0.1:8001/docs</C> to see your routes and try them.
          </P>
          <Callout kind="note" title="Why port 8001">
            uvicorn and <C>spidder dev</C> both use port 8000 if you don&apos;t choose one, and two programs can&apos;t share
            a port. Here the backend has 8001 and the page has 8000.
          </Callout>
        </Step>
        <Step n={3} title="Tell the page where the backend is">
          <P>
            Add one line at the end of <C>web/pyproject.toml</C>, under <C>[tool.spidder]</C>:
          </P>
          <CodeBlock lang="toml" title="web/pyproject.toml, shortened" code={`[tool.spidder]
entry = "app.py"
api = "http://127.0.0.1:8001"`} />
          <P>
            Your page asks for <C>/api/books</C> on its own address, and <C>spidder dev</C> passes it on to the backend, as
            in <A href={`${chapterHref("sending")}#headers`}>Sending data</A>.
          </P>
        </Step>
        <Step n={4} title="Let spidder write api.py">
          <CodeBlock
            lang="bash"
            title="Terminal 2, in library/"
            code={`spidder api backend.main:app --out web/api.py`}
          />
          <P>
            <C>backend.main:app</C> is the same name you gave uvicorn. The command ends with{" "}
            <C>Wrote web/api.py: 3 addresses and 2 types.</C> Open that file and look. First, a type for each model:
          </P>
          <CodeBlock lang="python" title="web/api.py, the types" code={types} />
          <P>
            They are your models, with the same names and fields. <C>NotRequired</C> says that a page may leave{" "}
            <C>copies</C> out when it sends a new book. Then, a function for each route:
          </P>
          <CodeBlock lang="python" title="web/api.py, the addresses" code={addresses} />
          <List>
            <li>
              Each is named after the route&apos;s own function, with <C>_url</C> at the end: <C>list_books</C> gives{" "}
              <C>list_books_url</C>.
            </li>
            <li>
              It only makes the address. <C>borrow_book_url(2)</C> gives <C>&quot;/api/books/2/borrow&quot;</C>, and{" "}
              <C>list_books_url(search=&quot;du&quot;)</C> gives <C>&quot;/api/books?search=du&quot;</C>.
            </li>
            <li>
              Under it, you can read which method the route wants, what it takes and what it gives.
            </li>
          </List>
          <Callout kind="note" title="This command runs your backend's code">
            To read <C>backend.main:app</C>, spidder imports it, as uvicorn does. Use it on your own backend only. It is the
            one spidder command that does this: <C>spidder dev</C>, <C>spidder check</C> and <C>spidder build</C> never run
            your backend.
          </Callout>
        </Step>
        <Step n={5} title="Write the page">
          <P>
            Replace everything in <C>web/app.py</C> with this:
          </P>
          <CodeBlock lang="python" title="web/app.py" code={page} />
          <P>Three places use what the backend told us:</P>
          <List>
            <li>
              <Strong>Loading.</Strong> <C>fetch(list_books_url(search=search))</C> loads the books. The address reads{" "}
              <C>search</C>, so typing in the box loads again. The next line says what the data is:{" "}
              <C>books: list[Book] | None = data</C>. It is <C>None</C> until the answer arrives.
            </li>
            <li>
              <Strong>Changing.</Strong> Each <C>BookRow</C> has its own{" "}
              <C>post(borrow_book_url(book[&quot;id&quot;]))</C>. After it works, <C>then=on_changed</C> loads the list again.
            </li>
            <li>
              <Strong>Adding.</Strong> <C>new: NewBook = {"{"}...{"}"}</C> builds what the route takes, and <C>add(new)</C>{" "}
              sends it.
            </li>
          </List>
        </Step>
        <Step n={6} title="Run it">
          <CodeBlock lang="bash" title="Terminal 2, in library/web/" code={`cd web
spidder dev      # open http://127.0.0.1:8000/`} />
          <P>
            Below is the same page, compiled from the code above. This site has no FastAPI, so a stand-in in your browser
            answers as <C>backend/main.py</C> does. Try these, and watch the requests:
          </P>
          <List>
            <li>
              Press <Strong>Add</Strong> with both boxes empty. The backend refuses, and the page says which field is wrong.
              You wrote no code for that check in the page: it is <C>min_length=1</C> in the backend.
            </li>
            <li>
              Borrow <Strong>Kindred</Strong> twice. The second time, the page shows the backend&apos;s own words:{" "}
              &quot;Every copy is out.&quot;
            </li>
            <li>
              Type <Strong>du</Strong> in the first box.
            </li>
          </List>
          <StandInApi src="/live/learn/fastapi/app.js" exportName="Library" title="web/app.py, compiled and running" />
        </Step>
      </Part>

      <Part id="typed-line" kind="concept" title="The line with the type">
        <P>This line looks as if it does nothing:</P>
        <CodeBlock lang="python" code={`books: list[Book] | None = data`} />
        <P>
          And when the app runs, it does nothing: <C>books</C> is <C>data</C>. It is there for you. What a server answers
          could be anything, so without this line nobody can tell you that a field is wrong. Here is the same mistake,{" "}
          <C>titel</C>, in two pages. This one has no typed line:
        </P>
        <CodeBlock lang="python" title="untyped.py" code={untyped} />
        <CodeBlock lang="bash" title="spidder check untyped.py" code={untypedSays} />
        <P>And this one has it:</P>
        <CodeBlock lang="python" title="typed.py" code={typed} mark={[10]} />
        <CodeBlock lang="bash" title="spidder check typed.py" code={typedSays} />
        <P>
          <C>spidder dev</C> and <C>spidder build</C> print the same warning, and your editor shows it on the line. With the
          type, the editor also offers the field names as you type. A warning doesn&apos;t stop the app from building.
        </P>
        <Callout kind="note" title="Two places it can't see">
          <P>
            <Strong>Data with no type.</Strong> Write the typed line after each <C>fetch</C>. A prop with the type, such as{" "}
            <C>BookRow(book: Book)</C>, works too.
          </P>
          <P>
            <Strong>A dict written inside the call</Strong>, such as <C>add({"{"}&quot;titel&quot;: title{"}"})</C>. Give it
            its type on a line of its own first, as <C>new: NewBook</C> does in the page.
          </P>
        </Callout>
      </Part>

      <Part id="rename" kind="build" title="The backend changes a name">
        <P>
          This happens in every real project. Someone decides that <C>copies_left</C> is a better name, and changes it in{" "}
          <C>Book</C>. Go through it one step at a time:
        </P>
        <RenameLab renamed={renamed} current={current} />
        <P>
          In step 1, <C>spidder dev</C> shows you a <C>KeyError</C>, if you happen to open that page. A visitor of the built
          app gets no message, only a row without its number. That is why step 2 matters: run <C>spidder api</C> each time
          the backend&apos;s routes or models change. If <C>spidder dev</C> is running, it sees the new <C>api.py</C> and
          prints the warnings by itself.
        </P>
        <H3>Let CI remember it for you</H3>
        <P>
          Commit <C>api.py</C> with your code. With <C>--check</C>, the command writes nothing, and fails if the file is old.
          Add it where your backend&apos;s tests run:
        </P>
        <CodeBlock lang="bash" title="In CI, in library/" code={`spidder api backend.main:app --out web/api.py --check`} />
      </Part>

      <Part id="grows" kind="concept" title="When the project grows">
        <P>
          A real backend is not one file. It has folders for its routes, its models and its database. Nothing changes for
          the page:
        </P>
        <CodeBlock
          lang="bash"
          title="library/"
          code={`library/
├── backend/
│   ├── main.py             # app = FastAPI(), then app.include_router(books.router)
│   ├── routers/
│   │   ├── books.py        # list_books, add_book, borrow_book
│   │   └── members.py
│   └── models/
│       ├── book.py         # Book, NewBook
│       └── member.py
└── web/
    ├── pyproject.toml
    ├── api.py              # still one file, for the whole backend
    ├── app.py              # the Router
    ├── components/
    │   └── book_row.py
    └── pages/
        ├── books.py        # from api import Book, list_books_url
        └── members.py      # from api import Member, list_members_url`}
        />
        <P>
          <C>spidder api backend.main:app</C> asks the finished app, so it doesn&apos;t matter which file a route is in. Move{" "}
          <C>Book</C> and the three routes into folders like these, run <C>--check</C>, and it still says{" "}
          <C>web/api.py is up to date.</C>
        </P>
        <P>
          Each page imports the names it uses. The built app leaves the rest of <C>api.py</C> out, so a backend with 200
          routes doesn&apos;t make your pages bigger.
        </P>
        <Table
          head={["You want", "Write"]}
          rows={[
            [
              "A page for one book, at /books/2",
              <>
                <C key="a">fetch(get_book_url(int(id)))</C>. The page&apos;s <C key="b">id</C> is text and the backend&apos;s is a
                number. For <C key="c">/books/abc</C>, nothing is requested, and <C key="d">error</C> says that{" "}
                <C key="e">abc</C> isn&apos;t a number. See <A key="f" href={chapterHref("pages")}>Pages</A>
              </>,
            ],
            [
              "Only for people who signed in",
              <>
                <C key="a">fetch(list_books_url(), headers={"{"}&quot;Authorization&quot;: f&quot;Bearer {"{"}token{"}"}&quot;{"}"})</C>, and the
                check in the backend. <C key="b">spidder api</C> prints which routes want a header
              </>,
            ],
            [
              <>Addresses that don&apos;t start with <C key="a">/api/</C></>,
              <>
                <C key="a">api-path = &quot;/shop&quot;</C> in <C key="b">pyproject.toml</C>. See{" "}
                <A key="c" href="/docs/fastapi#path">A backend at another path</A>
              </>,
            ],
          ]}
        />
      </Part>

      <Part id="online" kind="build" title="Put both online">
        <P>
          While you write the app there are two servers. Online, one is enough: <C>spidder build</C> writes plain files to{" "}
          <C>web/dist/</C>, and FastAPI can send files. Add this to <C>backend/main.py</C>:
        </P>
        <CodeBlock
          lang="python"
          title="backend/main.py"
          code={`from fastapi.staticfiles import StaticFiles

# ... the app and its routes ...

# The last line of the file: it answers every address that no route above has.
app.mount("/", StaticFiles(directory="web/dist", html=True))`}
        />
        <P>Then build the page, and start the backend from the <C>library</C> folder:</P>
        <CodeBlock
          lang="bash"
          title="Terminal, in library/"
          code={`cd web && spidder build && cd ..
uvicorn backend.main:app --port 8001     # open http://127.0.0.1:8001/`}
        />
        <P>
          Now the page and <C>/api/books</C> have the same address, and <C>spidder dev</C> isn&apos;t needed. Your server
          needs only the <C>backend</C> folder and <C>web/dist</C>. Run <C>spidder build</C> before you start the backend: it
          stops with an error if <C>web/dist</C> isn&apos;t there.
        </P>
        <H3>If your app has several pages</H3>
        <P>
          With a <C>Router</C>, someone can open <C>/books/2</C> directly, and there is no file with that name. The page
          still opens, because <C>spidder build</C> also writes <C>404.html</C>, but the browser is told{" "}
          <C>404 Not Found</C>, and search engines leave such pages out. Send <C>index.html</C> instead, as in{" "}
          <A href={chapterHref("pages")}>Pages</A>. In FastAPI, use this in place of the last line:
        </P>
        <CodeBlock
          lang="python"
          title="backend/main.py"
          code={`class Web(StaticFiles):
    def lookup_path(self, path):
        full_path, found = super().lookup_path(path)
        if found is None and not path.startswith("api"):
            return super().lookup_path("index.html")
        return full_path, found


app.mount("/", Web(directory="web/dist", html=True))`}
        />
        <P>
          An address under <C>/api</C> that no route has still answers <C>404 Not Found</C>, so a misspelt one is easy to
          notice.
        </P>
        <Callout kind="warning" title="The backend is what keeps you safe">
          <P>
            Anyone can call <C>/api/books</C> without your page. So the backend must check every request: what was sent, and
            who sent it. The types in <C>api.py</C> help you write the page. They protect nothing.
          </P>
          <P>
            FastAPI also shows all its routes to everyone, at <C>/docs</C> and <C>/openapi.json</C>. If you don&apos;t want
            that, write <C>FastAPI(openapi_url=None)</C>. <C>spidder api backend.main:app</C> still works.
          </P>
        </Callout>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "import_api", label: "import api", file: "import_api.py", output: importApi },
              { id: "wrong_name", label: "A name that isn't there", file: "wrong_name.py", output: wrongName },
              { id: "no_id", label: "An address without its id", file: "no_id.py", output: noId },
            ]}
          />
        </div>
        <Table
          head={["You see", "Why, and what to do"]}
          rows={[
            [
              <C key="a">404 Not Found: spidder dev has nothing at /api/books, and it has no backend to ask</C>,
              <>The <C key="a">api</C> line of step 3 is missing from <C key="b">web/pyproject.toml</C>.</>,
            ],
            [
              <C key="a">502 Bad Gateway: spidder dev could not reach the API at http://127.0.0.1:8001</C>,
              "The backend isn't running, or it runs on another port. Look at terminal 1.",
            ],
            [
              <C key="a">cannot listen on port 8000: Address already in use</C>,
              <>Something else has the port. Is your backend on 8000? Give it <C key="a">--port 8001</C>.</>,
            ],
            [
              <C key="a">web/api.py isn&apos;t what backend.main:app gives</C>,
              <>The backend changed, or someone changed <C key="a">api.py</C> by hand. Don&apos;t edit it: run <C key="b">spidder api</C> again.</>,
            ],
          ]}
        />
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "What does list_books_url(search=\"du\") do?",
              options: [
                { text: "It loads the books from the backend" },
                { text: "It gives the address, \"/api/books?search=du\"; fetch does the loading", correct: true },
                { text: "It runs list_books from backend/main.py" },
              ],
              explanation: "The functions in api.py only make addresses. You give the address to fetch or post, as before.",
            },
            {
              question: "The backend renames a field. When does spidder tell you which lines of the page to change?",
              options: [
                { text: "At once, because it watches the backend" },
                { text: "After you run spidder api again: then api.py has the new name", correct: true },
                { text: "Never: you have to search for them" },
              ],
              explanation: "spidder compares your page with api.py. Run spidder api when the backend changes, and --check in CI in case you forget.",
            },
            {
              question: "A page has the right types. Can the backend skip its own checks?",
              options: [
                { text: "Yes, the types already checked the data" },
                { text: "No: anyone can call the backend without your page", correct: true },
              ],
              explanation: "Types help you while you write the page. Only the backend can protect your data.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>
              Two folders: <C>backend/</C> is a normal FastAPI app, and <C>web/</C> is a spidder project with{" "}
              <C>api = &quot;http://127.0.0.1:8001&quot;</C>.
            </>,
            <>
              <C>spidder api backend.main:app --out web/api.py</C> writes the types and the addresses. Run it again when the
              backend changes.
            </>,
            <>
              <C>fetch(list_books_url())</C>, then <C>books: list[Book] | None = data</C>. The typed line is what lets
              spidder and your editor help.
            </>,
            <>
              <C>--check</C> in CI finds an old <C>api.py</C>. Online, FastAPI can send <C>web/dist</C> itself.
            </>,
          ]}
        />
        <P>
          <A href="/docs/fastapi">A FastAPI backend</A> has every rule in one place, and the Cookbook&apos;s{" "}
          <A href="/cookbook/fastapi-types">Types from your FastAPI backend</A> is a finished app to copy, with tests.
        </P>
      </Part>
    </ChapterLayout>
  );
}
