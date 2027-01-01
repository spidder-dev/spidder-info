import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, P, Step, Strong, Table } from "@/components/docs/prose";
import { Flow } from "@/components/guides/Flow";
import { GuideLayout, Part, Questions, guideMetadata } from "@/components/guides/GuideLayout";
import { StandInApi } from "@/components/learn/StandInApi";
import { readDemo } from "@/lib/demos";
import { site } from "@/lib/site";

export const metadata = guideMetadata("fastapi-frontend");

export default async function FastapiFrontendGuide() {
  const [backend, page, build] = await Promise.all([
    readDemo("spidder/guides/lunch/main.py"),
    readDemo("spidder/guides/lunch/web/app.py"),
    readDemo("public/live/guides/lunch-build.txt"),
  ]);
  const size = build.match(/app\.js \(.*?([\d.]+ KB) gzipped\)/)![1];

  return (
    <GuideLayout
      slug="fastapi-frontend"
      answer={
        <>
          FastAPI gives you an API, not a page. With spidder you write the page in Python too. It compiles to plain files, and FastAPI sends
          them from the same address as your API: one project, one server, and no JavaScript to write.
        </>
      }
    >
      <StandInApi src="/live/guides/lunch.js" exportName="Lunch" title="Vote for lunch" />
      <P>
        This is the page you build below. On this site a small stand-in answers it. On your computer, FastAPI does.
      </P>

      <Part id="how-it-fits" title="How it fits together">
        <Flow
          arrows={["spidder build", "one address"]}
          stops={[
            { where: "You write", what: "Two Python files", note: "main.py is the API. web/app.py is the page." },
            { where: "Your server", what: "FastAPI", note: "Sends the page, and answers /api/. It needs no Node.", main: true },
            { where: "Each visitor's browser", what: "The page", note: `${size} of JavaScript, made from your Python.` },
          ]}
        />
      </Part>

      <Part id="build-it" title="Build it">
        <Step n={1} title="Install, and make a folder">
          <CodeBlock lang="bash" title="Terminal" code={`pip install spidder fastapi uvicorn\nmkdir -p lunch/web\ncd lunch`} />
        </Step>
        <Step n={2} title="Write the API">
          <CodeBlock lang="python" title="main.py" code={backend} />
          <P>An ordinary FastAPI app. Only the last line is about the page: it sends the files spidder makes.</P>
        </Step>
        <Step n={3} title="Write the page">
          <CodeBlock lang="python" title="web/app.py" code={page} />
          <P>
            <C>fetch</C> loads the dishes, and <C>post</C> sends a vote. The text in <C>[&quot;...&quot;]</C> is Tailwind CSS: spidder makes
            the styles too.
          </P>
        </Step>
        <Step n={4} title="Build the page, and start the server">
          <CodeBlock lang="bash" title="Terminal, in lunch/" code={`cd web && spidder build && cd ..\nuvicorn main:app --port 8001`} />
          <P>
            Open <C>http://127.0.0.1:8001/</C> and vote. To put it online, run the same two commands on any server that runs FastAPI.
          </P>
        </Step>
        <Step n={5} title="While you work on the page">
          <P>Keep the server running, and open a second terminal. The page now reloads each time you save:</P>
          <CodeBlock lang="bash" title="Second terminal, in lunch/web/" code="spidder dev --api http://127.0.0.1:8001" />
        </Step>
      </Part>

      <Part id="which-one" title="Which frontend fits your FastAPI app?">
        <Table
          head={["Frontend", "You write", "Choose it when"]}
          rows={[
            [<Strong key="a">Jinja templates, with or without htmx</Strong>, "HTML, with Python on the server", "Your pages are mostly text, lists and forms, and a request for each click is fine."],
            [<Strong key="a">React, Vue or Svelte</Strong>, "JavaScript or TypeScript", "Your team knows JavaScript, or you need one of its many ready-made libraries."],
            [<Strong key="a">Streamlit or Gradio</Strong>, "Python", "You want a quick tool around data or a model, with pandas right beside the page."],
            [<Strong key="a">spidder</Strong>, "Python", "You want your own design and a page that reacts at once, all in Python."],
          ]}
        />
        <P>
          spidder is {site.status.toLowerCase()}, so its details can still change, and it has fewer ready-made parts than React.{" "}
          <A href="/benchmarks">The benchmarks</A> compare it with eight other Python frameworks, and show where they do better.
        </P>
      </Part>

      <Part id="questions" title="Questions">
        <Questions
          items={[
            ["Do I have to set up CORS?", <>No. The page and the API have the same address. While you work, <C key="c">spidder dev</C> passes <C key="d">/api/</C> on to FastAPI.</>],
            ["Can the page use pandas or SQLAlchemy?", "Not directly, because the page runs in the browser. Use them in a route, and load the result with fetch."],
            ["What keeps my data safe?", "Your routes do. Anyone can call an API without its page, so check every request in FastAPI."],
            [
              "Can the page know my models?",
              <>
                Yes. <C key="c">spidder api main:app --out web/api.py</C> writes a type for each model, and warns you when a field&apos;s name
                changes. See <A key="a" href="/docs/fastapi">A FastAPI backend</A>.
              </>,
            ],
          ]}
        />
      </Part>

      <Part id="next" title="Go further">
        <P>
          The course builds a bigger app with types, forms and errors, step by step:{" "}
          <A href="/docs/learn/fastapi">Connect a FastAPI backend</A>. If your page needs no server at all,{" "}
          <A href="/guides/github-pages">put it on GitHub Pages</A>.
        </P>
      </Part>
    </GuideLayout>
  );
}
