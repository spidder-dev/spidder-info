import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, Callout, H3, List, P, Step, Strong, Table } from "@/components/docs/prose";
import { ChapterLayout, Definition, Part, Recap } from "@/components/learn/ChapterLayout";
import { Quiz } from "@/components/learn/Quiz";
import { ErrorTerminal } from "@/components/sections/ErrorTerminal";
import { readDemo } from "@/lib/demos";
import { chapterHref } from "@/lib/learn";
import { chapterMetadata } from "@/lib/metadata";

export const metadata = chapterMetadata("deploy");

const transcript = (name: string) => readDemo(`public/live/learn/deploy/${name}.txt`).then((text) => text.trimEnd());

export default async function Page() {
  const [dryRun, first, unchanged, changed, branch, log, hosts, notGit, notGitHub, notInstalled] = await Promise.all([
    transcript("dry-run"),
    transcript("first"),
    transcript("unchanged"),
    transcript("changed"),
    transcript("branch"),
    transcript("log"),
    transcript("hosts"),
    transcript("not-git"),
    transcript("not-github"),
    transcript("not-installed"),
  ]);

  return (
    <ChapterLayout
      slug="deploy"
      learn={[
        "know what a build is, and why any static host can serve it",
        "put an app on GitHub Pages with spidder deploy, and update it",
        "deploy to Netlify, Vercel, Cloudflare Pages or Surge with their own tools",
        "read what deploy prints, and fix the three errors you are most likely to meet",
      ]}
    >
      <Part id="static" kind="concept" title="An app is a folder of files">
        <P>
          <C>spidder build</C> compiles your app into a folder, <C>dist/</C>. Everything the app needs is in it: an{" "}
          <C>index.html</C> that loads it, the compiled JavaScript, the CSS, and whatever you put in <C>public/</C>, such
          as images or a <C>CNAME</C>. There is no Python in it, and nothing that has to run on a server.
        </P>
        <Definition term="Static host">
          A service that stores files and sends them to whoever asks, as they are. GitHub Pages, Netlify, Vercel,
          Cloudflare Pages and Surge all do it, free for small sites. A spidder app needs nothing more.
        </Definition>
        <P>
          Putting an app online is copying <C>dist/</C> to one of them. <C>spidder deploy</C>, new in spidder 0.19.0,
          does the build and the copy in one command. It takes every option <C>spidder build</C> takes, and a few of its
          own:
        </P>
        <Table
          head={["Option", "Does"]}
          rows={[
            [<C key="a">--host</C>, <>where to: <C key="b">github</C> (the default), <C key="c">netlify</C>, <C key="d">vercel</C>, <C key="e">cloudflare</C> or <C key="f">surge</C></>],
            [<C key="a">--dry-run</C>, "build, and say what it would do, without doing it"],
            [<><C key="a">--remote</C>, <C key="b">--branch</C></>, <>for GitHub Pages: the git remote to push to, <C key="c">origin</C> by default, and the branch, <C key="d">gh-pages</C></>],
            [<C key="a">--project</C>, "for Cloudflare Pages: the project's name, the app's folder name by default"],
            [<C key="a">--domain</C>, "for Surge: the address to publish at"],
          ]}
        />
        <P>
          spidder holds no password or token of yours. It pushes with git, or runs the host&apos;s own tool, and they
          sign in as they always do.
        </P>
      </Part>

      <Part id="github" kind="build" title="Put an app on GitHub Pages">
        <P>
          GitHub Pages serves a site from a branch of a repository. <C>spidder deploy</C> builds the app, commits the
          build as that branch, <C>gh-pages</C>, and pushes it. The transcripts below are real: a counter app in a
          repository named <C>notes</C>, owned by <C>you</C>, deployed by the spidder that made this page.
        </P>
        <Step n={1} title="Put the app in a GitHub repository">
          <P>
            Create a repository on GitHub, and push your app to it as you would any code. spidder reads the address of
            the remote <C>origin</C> to know which repository, and so which address, the site will have. Put{" "}
            <C>dist/</C> in <C>.gitignore</C>: the build goes to its own branch, not to yours.
          </P>
          <CodeBlock
            lang="bash"
            title="Terminal"
            code={`git init -b main
git remote add origin https://github.com/you/notes.git
printf 'dist/\\n' > .gitignore
git add app.py .gitignore
git commit -m "A counter"
git push -u origin main`}
          />
        </Step>
        <Step n={2} title="See what it would do">
          <CodeBlock lang="bash" title="spidder deploy --dry-run" code={dryRun} />
          <P>
            The first line is about the address. A repository named <C>notes</C> is a <Strong>project site</Strong>,
            served from a folder, <C>you.github.io/notes/</C>, so spidder builds the app for that folder, as if you had
            given <C>--base /notes/</C>: its links, images and pages work there (see{" "}
            <A href={chapterHref("pages")}>Pages</A>). Then it builds, and says what it would push. Nothing is pushed.
          </P>
          <Table
            head={["The repository", "Served at", "Built for"]}
            rows={[
              [<C key="a">you/notes</C>, <C key="b">https://you.github.io/notes/</C>, <C key="c">/notes/</C>],
              [<C key="a">you/you.github.io</C>, <C key="b">https://you.github.io/</C>, <C key="c">/</C>],
              [<>any, with a <C key="a">CNAME</C> file in <C key="b">public/</C></>, "the domain the CNAME names", <C key="c">/</C>],
            ]}
          />
        </Step>
        <Step n={3} title="Deploy">
          <CodeBlock lang="bash" title="spidder deploy" code={first} />
          <P>
            The <C>To</C> lines are git&apos;s, as it pushes: the branch is new. git signs in to GitHub as it does for
            your own <C>git push</C>, with your key or saved token. The last line is there the first time only: GitHub
            doesn&apos;t serve a branch until you tell it to.
          </P>
          <List>
            <li>
              In the repository on GitHub, open <Strong>Settings</Strong>, then <Strong>Pages</Strong>.
            </li>
            <li>
              Under <Strong>Build and deployment</Strong>, choose <Strong>Deploy from a branch</Strong>, the branch{" "}
              <C>gh-pages</C>, and the folder <C>/ (root)</C>. Save.
            </li>
            <li>A minute or so later, the site is at the address deploy printed.</li>
          </List>
        </Step>
        <Step n={4} title="Deploy again">
          <P>Run it again without changing anything:</P>
          <CodeBlock lang="bash" title="spidder deploy" code={unchanged} />
          <P>
            The build came out the same, so nothing is pushed. Change the button to say Press me, commit, and deploy:
          </P>
          <CodeBlock lang="bash" title="spidder deploy" code={changed} />
          <P>
            Each deploy is one commit on <C>gh-pages</C>, named after the commit of your own branch it was built from:
          </P>
          <CodeBlock lang="bash" title="git log --format='%h %s' gh-pages" code={log} />
        </Step>
        <H3>What is on the branch</H3>
        <CodeBlock lang="bash" title="git ls-tree -r --name-only gh-pages" code={branch} />
        <List>
          <li>
            The branch holds the build and nothing else. Your own branch, its files and what you have staged are not
            touched: spidder makes the commit to the side, in an index of its own.
          </li>
          <li>
            An app with a <C>Router</C> also gets <C>404.html</C>, the app again. GitHub Pages has no rewrites, so that
            is how it shows the right page at <C>/notes/people/ada</C>; see <A href={chapterHref("pages")}>Pages</A>.
          </li>
          <li>
            <C>.nojekyll</C> is empty. Without it, GitHub Pages runs Jekyll on the branch, which leaves out folders
            whose names start with <C>_</C>.
          </li>
          <li>
            <C>dist/</C> also holds <C>.spidder-files</C>, the list of what the build wrote, so the next build can remove
            what it no longer writes. It stays out of the branch.
          </li>
        </List>
        <Callout kind="tip" title="A domain of your own">
          Put a file named <C>CNAME</C> in <C>public/</C>, holding just the domain: <C>notes.example.com</C>. It is
          copied into the build, GitHub Pages serves the site at that domain, and spidder builds for the root, not for{" "}
          <C>/notes/</C>. Point the domain at GitHub as its{" "}
          <A href="https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site">
            custom domain guide
          </A>{" "}
          says.
        </Callout>
        <P>
          To deploy on every push instead, without running a command, copy the workflow from{" "}
          <A href="/guides/github-pages#on-every-push">Put a Python web app on GitHub Pages</A>.
        </P>
      </Part>

      <Part id="hosts" kind="concept" title="Netlify, Vercel, Cloudflare Pages and Surge">
        <P>
          These hosts each have a command-line tool that uploads a folder. You install it and sign in once; after that,{" "}
          <C>spidder deploy --host</C> builds the app for the host and runs its tool on <C>dist/</C>:
        </P>
        <CodeBlock lang="bash" title="What each host's deploy runs" code={hosts} />
        <Table
          head={["--host", "Install and sign in once", "The build adds"]}
          rows={[
            [<C key="a">netlify</C>, <><C key="b">npm install -g netlify-cli</C>, <C key="c">netlify login</C></>, <><C key="d">_redirects</C>, so every path shows the app</>],
            [<C key="a">vercel</C>, <><C key="b">npm install -g vercel</C>, <C key="c">vercel login</C></>, <><C key="d">vercel.json</C>, with the same rewrite</>],
            [<C key="a">cloudflare</C>, <><C key="b">npm install -g wrangler</C>, <C key="c">wrangler login</C></>, "nothing: Cloudflare Pages shows index.html for unknown paths"],
            [<C key="a">surge</C>, <><C key="b">npm install -g surge</C>, then <C key="c">surge login</C></>, <><C key="d">200.html</C>, the app again</>],
          ]}
        />
        <P>
          These sites are served from the root of their address, so the app is built for <C>/</C>. The first time, a
          tool may ask which site or project to deploy to.
        </P>
        <H3>Settings, so the command stays short</H3>
        <P>
          <C>host</C>, <C>project</C> and <C>domain</C> can go in the app&apos;s <C>pyproject.toml</C>, beside the
          build&apos;s settings, so <C>spidder deploy</C> alone does the right thing:
        </P>
        <CodeBlock
          lang="bash"
          title="pyproject.toml"
          code={`[tool.spidder]
host = "surge"
domain = "notes.surge.sh"`}
        />
        <Callout kind="note" title="Only the app goes online">
          <C>spidder deploy</C> publishes the files of the app. A server your app talks to, such as a FastAPI backend, is
          deployed on its own, and the app calls it at its address. <C>spidder dev --api</C> forwards <C>/api/</C>{" "}
          requests to it only while you develop.
        </Callout>
      </Part>

      <Part id="mistakes" kind="build" title="Mistakes you will make">
        <div className="my-6">
          <ErrorTerminal
            errors={[
              { id: "not-git", label: "Not a git repository", file: "deploy --dry-run", output: notGit },
              { id: "not-github", label: "A remote that isn't GitHub", file: "deploy --dry-run", output: notGitHub },
              { id: "not-installed", label: "The host's tool isn't installed", file: "deploy --host netlify", output: notInstalled },
            ]}
          />
        </div>
        <List>
          <li>
            <Strong>Deploying from a folder that isn&apos;t a repository.</Strong> GitHub Pages serves a repository, so
            create one first, or deploy to another host.
          </li>
          <li>
            <Strong>A repository on GitLab or elsewhere.</Strong> <C>--remote</C> names a GitHub remote if you have one
            besides <C>origin</C>.
          </li>
          <li>
            <Strong>Forgetting the Pages setting.</Strong> The push works, and the address shows GitHub&apos;s 404 page
            until the repository&apos;s Pages source is set to <C>gh-pages</C>.
          </li>
          <li>
            <Strong>Uploading dist/ by hand, built for the wrong folder.</Strong> An app with pages, built for{" "}
            <C>/</C> and served from <C>/notes/</C>, links to <C>/people</C>, outside the site. <C>spidder deploy</C>{" "}
            works the folder out; by hand, build with <C>--base /notes/</C>.
          </li>
        </List>
      </Part>

      <Part id="check" kind="concept" title="Check yourself">
        <Quiz
          questions={[
            {
              question: "Your repository is github.com/ada/recipes. Where does spidder deploy put the site?",
              options: [
                { text: "https://ada.github.io/" },
                { text: "https://ada.github.io/recipes/", correct: true },
                { text: "https://recipes.github.io/" },
              ],
              explanation: "A project site is served from a folder named after the repository, and spidder builds for that folder.",
            },
            {
              question: "You run spidder deploy twice without changing anything. What does the second run push?",
              options: [
                { text: "Nothing", correct: true },
                { text: "An empty commit" },
                { text: "The same files again" },
              ],
              explanation: "The build came out the same as what gh-pages holds, so there is nothing to push.",
            },
            {
              question: "What does spidder need from you to deploy to Netlify?",
              options: [
                { text: "Your Netlify token in pyproject.toml" },
                { text: "The netlify tool, installed and signed in once", correct: true },
              ],
              explanation: "spidder holds no sign-in. It runs netlify deploy, which uses its own.",
            },
          ]}
        />
      </Part>

      <Part id="recap" kind="concept" title="Recap">
        <Recap
          points={[
            <>A build is a folder of files, so any static host can serve it.</>,
            <><C>spidder deploy</C> builds and puts <C>dist/</C> online: GitHub Pages by default, by pushing the <C>gh-pages</C> branch with git.</>,
            <>A project site is served from a folder named after its repository, and deploy builds for it. A <C>CNAME</C> in <C>public/</C> serves it at your own domain.</>,
            <>Netlify, Vercel, Cloudflare Pages and Surge are deployed with their own tools, which you sign in to once. <C>--dry-run</C> shows what would happen.</>,
          ]}
        />
      </Part>
    </ChapterLayout>
  );
}
