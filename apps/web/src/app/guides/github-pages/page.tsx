import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, Callout, P, Step, Strong, Table } from "@/components/docs/prose";
import { Flow } from "@/components/guides/Flow";
import { GuideLayout, Part, Questions, guideMetadata } from "@/components/guides/GuideLayout";
import { readDemo } from "@/lib/demos";
import { pyodideSize } from "@/lib/python-in-browsers";

export const metadata = guideMetadata("github-pages");

/** GitHub's own actions, as their starter workflow for static sites puts them together. */
const workflow = `name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency: pages

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.14"
      - uses: actions/configure-pages@v6
        id: pages
      - run: pip install spidder
      - run: spidder build --base "\${{ steps.pages.outputs.base_path }}/"
      - uses: actions/upload-pages-artifact@v5
        with:
          path: dist
      - uses: actions/deploy-pages@v5
        id: deployment`;

export default async function GithubPagesGuide() {
  const [app, deploy] = await Promise.all([readDemo("spidder/guides/bill/app.py"), readDemo("public/live/guides/bill-deploy.txt")]);
  const size = deploy.match(/app\.js \(.*?([\d.]+ KB) gzipped\)/)![1];

  return (
    <GuideLayout
      slug="github-pages"
      answer={
        <>
          GitHub Pages can&apos;t run Python: it only sends files. So a Flask, Django or Streamlit app can&apos;t run there as it is. An app that
          runs in the visitor&apos;s browser can. spidder turns your Python into that kind of app, and one command puts it online.
        </>
      }
    >
      <LiveExample src="/live/guides/bill.js" exportName="SplitTheBill" title="Split the bill" showWrites={false} />

      <Part id="how-it-works" title="How it works">
        <Flow
          arrows={["spidder deploy", "a link"]}
          stops={[
            { where: "You write", what: "app.py", note: "One Python file." },
            { where: "GitHub Pages", what: "Plain files", note: `HTML, CSS and ${size} of JavaScript. Nothing has to run there.`, main: true },
            { where: "Each visitor's browser", what: "The app", note: "Every click is handled here, with no server to wait for." },
          ]}
        />
      </Part>

      <Part id="put-it-online" title="Put it online">
        <Step n={1} title="Write the app">
          <CodeBlock lang="bash" title="Terminal" code={`pip install spidder\nmkdir bill\ncd bill`} />
          <CodeBlock lang="python" title="app.py" code={app} />
          <P>
            Run <C>spidder dev</C> and open <C>http://localhost:8000</C> to see it while you write.
          </P>
        </Step>
        <Step n={2} title="Put it in a GitHub repository">
          <P>
            Make an empty repository on GitHub, here named <C>bill</C>. Use your own name in place of <C>you</C>.
          </P>
          <CodeBlock
            lang="bash"
            title="Terminal, in bill/"
            code={`git init -b main
git remote add origin https://github.com/you/bill.git
echo "dist/" > .gitignore
git add app.py .gitignore
git commit -m "Split the bill"
git push -u origin main`}
          />
        </Step>
        <Step n={3} title="Deploy">
          <CodeBlock lang="text" title="spidder deploy" code={`$ spidder deploy\n${deploy.trimEnd()}`} numbers={false} />
          <P>
            spidder builds the app, and pushes the result to a branch of its own, <C>gh-pages</C>. Your <C>main</C> branch keeps only your
            Python.
          </P>
        </Step>
        <Step n={4} title="Switch Pages on, the first time only">
          <P>
            On GitHub, open the repository&apos;s <Strong>Settings</Strong>, then <Strong>Pages</Strong>. Choose <Strong>Deploy from a branch</Strong>,
            the branch <C>gh-pages</C> and the folder <C>/ (root)</C>, and save. About a minute later the app is at{" "}
            <C>https://you.github.io/bill/</C>.
          </P>
        </Step>
      </Part>

      <Part id="on-every-push" title="Or let GitHub deploy every push">
        <P>
          Add this file to your repository. In <Strong>Settings</Strong>, <Strong>Pages</Strong>, set the source to{" "}
          <Strong>GitHub Actions</Strong>. Then each push to <C>main</C> puts the newest version online, and you don&apos;t need{" "}
          <C>spidder deploy</C>.
        </P>
        <CodeBlock lang="yaml" title=".github/workflows/deploy.yml" code={workflow} />
      </Part>

      <Part id="what-works" title="What can and can't run on GitHub Pages">
        <Table
          head={["You have", "On GitHub Pages?", "How"]}
          rows={[
            [<Strong key="a">Documentation or a blog</Strong>, "Yes", "MkDocs, Sphinx and Pelican write HTML files, and you deploy those."],
            [<Strong key="a">An app people click in</Strong>, "Yes", `spidder compiles it before you deploy. The app above is ${size} of JavaScript.`],
            [
              <Strong key="a">A page that needs NumPy or pandas</Strong>,
              "Yes",
              <>
                Pyodide and PyScript run Python itself in the browser. It downloads about {pyodideSize} first.{" "}
                <A key="l" href="/guides/python-to-javascript">Compare them</A>.
              </>,
            ],
            [<Strong key="a">A Flask, Django, FastAPI or Streamlit app</Strong>, "Not as it is", "It needs a server that runs Python. Use a host that has one."],
          ]}
        />
      </Part>

      <Part id="questions" title="Questions">
        <Questions
          items={[
            ["Is it free?", "GitHub Pages is free for public repositories. So is spidder."],
            ["Can my app save data?", <>GitHub Pages has no database. Your app can send its data to an API somewhere else, such as <A key="a" href="/guides/fastapi-frontend">a FastAPI backend</A> that allows requests from your page&apos;s address.</>],
            ["Can I use my own domain?", <>Yes. Put a file named <C key="c">CNAME</C> in a folder named <C key="p">public</C>, with just the domain in it.</>],
            ["Can it have several pages?", <>Yes, with a <A key="a" href="/docs/pages">Router</A>. Each page gets an address of its own.</>],
          ]}
        />
        <Callout kind="warning" title="Everything you deploy is public">
          <P>Anyone can read the files your app is made of, so never put a password or a secret key in it.</P>
        </Callout>
      </Part>

      <Part id="next" title="Go further">
        <P>
          <A href="/docs/learn/deploy">Putting it online</A> explains each line that <C>spidder deploy</C> prints, and how to use Netlify, Vercel,
          Cloudflare Pages or Surge. Need an app to start from? <A href="/cookbook">The Cookbook</A> has many to copy.
        </P>
      </Part>
    </GuideLayout>
  );
}
