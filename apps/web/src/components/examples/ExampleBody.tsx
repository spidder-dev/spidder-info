import { CodeBlock } from "@/components/docs/CodeBlock";
import { LiveExample } from "@/components/docs/LiveExample";
import { A, C, List, P } from "@/components/docs/prose";
import { StandInApi } from "@/components/learn/StandInApi";
import { recipeHref, recipes } from "@/lib/cookbook";
import { readDemo } from "@/lib/demos";
import type { Example } from "@/lib/examples";
import { chapterHref, chapterIndex, chapters } from "@/lib/learn";

/** Render `code` spans in a short string. */
function Inline({ text }: { text: string }) {
  return <>{text.split(/(`[^`]+`)/).map((part, i) => (part.startsWith("`") ? <C key={i}>{part.slice(1, -1)}</C> : part))}</>;
}

function kb(bytes: number) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/** One example: what it puts together, the app running, its code, how it works, tasks to practise, and how to run it. */
export async function ExampleBody({ example, size }: { example: Example; size: number }) {
  const file = `${example.id}.py`;
  const recipe = example.recipe === undefined ? undefined : recipes.find((r) => r.id === example.recipe);
  if (example.recipe !== undefined && recipe?.ready === undefined) {
    throw new Error(`${example.id}: recipe "${example.recipe}" is not a ready recipe`);
  }
  const dir = `spidder/${example.folder}`;
  const others = example.files ?? [];
  const [python, compiled, ...otherSources] = await Promise.all([
    readDemo(`${dir}/${file}`),
    readDemo(`public/live/${example.folder}/${example.id}.js`),
    ...others.map((other) => readDemo(`${dir}/${other}`)),
  ]);
  // The first data file is the list; show it, and say where the rest go.
  const data = example.data ? await readDemo(`public/${example.data[0]}`) : null;
  const server = example.server ? await readDemo(`${dir}/${example.server}`) : null;

  return (
    <>
      <P>{example.summary}</P>
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="text-silk-3">Puts together</span>
        {example.concepts.map((c) => (
          <span key={c} className="rounded-full border border-venom/30 bg-venom/[0.06] px-2.5 py-1 text-silk">
            {c}
          </span>
        ))}
      </div>

      {example.server ? (
        <StandInApi src={`/live/${example.folder}/${example.id}.js`} exportName={example.exportName} light title={`${file}, live`} />
      ) : (
        <LiveExample src={`/live/${example.folder}/${example.id}.js`} exportName={example.exportName} light title={`${file}, live`} />
      )}
      <CodeBlock code={python.trimEnd()} lang="python" title={file} />
      {others.map((other, i) => (
        <CodeBlock key={other} code={otherSources[i].trimEnd()} lang="python" title={other} />
      ))}
      {data && example.data && (
        <>
          <P>
            The server is played by JSON files. <C>spidder dev</C> serves them from a <C>public/</C> folder beside the
            app, so this one goes in <C>public/{example.data[0]}</C>, and each item&apos;s details in files like{" "}
            <C>public/{example.data[1]}</C>.
          </P>
          <CodeBlock code={data.trimEnd()} lang="javascript" title={`public/${example.data[0]}`} numbers={false} />
        </>
      )}

      {server && example.server && (
        <>
          <P>
            It sends to a small server, <C>{example.server}</C>, written with Python&apos;s standard library. It reads the
            form and answers with what it received, and writes nothing to disk. A real app would read the form with its
            framework, such as Flask&apos;s <C>request.files</C> or FastAPI&apos;s <C>UploadFile</C>.
          </P>
          <CodeBlock code={server.trimEnd()} lang="python" title={example.server} />
        </>
      )}

      <h3 className="mt-10 mb-1 text-[18px] font-semibold tracking-tight text-silk">How it works</h3>
      <List>
        {example.notice.map((line) => (
          <li key={line}>
            <Inline text={line} />
          </li>
        ))}
      </List>

      <h3 className="mt-10 mb-1 text-[18px] font-semibold tracking-tight text-silk">Practise</h3>
      <P>
        Copy the code into <C>{file}</C>, run <C>spidder dev {file}</C>, and change it. Each task needs only what this
        example already uses. Open a hint when you are stuck.
      </P>
      <ol className="my-5 flex flex-col gap-3">
        {example.practise.map((p, i) => (
          <li key={p.task} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-5 py-4">
            <div className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-venom/40 font-mono text-[11px] text-venom-bright">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-relaxed text-silk">
                  <Inline text={p.task} />
                </p>
                <details className="group mt-2">
                  <summary className="cursor-pointer text-[13px] text-silk-3 select-none hover:text-silk-2">Show a hint</summary>
                  <p className="mt-2 text-[14px] leading-relaxed text-silk-2">
                    <Inline text={p.hint} />
                  </p>
                </details>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-5 py-4 text-[14px] text-silk-2 sm:grid-cols-[auto_1fr] sm:gap-x-6">
        <span className="text-silk-3">Run it</span>
        <span>
          {server && example.server && (
            <>
              <C>python3 {example.server}</C>, then in another terminal{" "}
            </>
          )}
          <C>
            spidder dev {file}
            {server ? " --api http://127.0.0.1:5000" : ""}
          </C>
          {others.length > 0 && (
            <>
              {" "}
              with{" "}
              {others.map((other, i) => (
                <span key={other}>
                  {i > 0 && " and "}
                  <C>{other}</C>
                </span>
              ))}{" "}
              beside it
            </>
          )}
          {data && (
            <>
              {" "}
              with the <C>public/</C> folder beside it
            </>
          )}
        </span>
        <span className="text-silk-3">Release build</span>
        <span>{kb(size)} gzipped, runtime included</span>
        <span className="text-silk-3">Learn it</span>
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {example.chapters.map((slug) => (
            <A key={slug} href={chapterHref(slug)}>
              {chapterIndex(slug) + 1}. {chapters[chapterIndex(slug)].title}
            </A>
          ))}
        </span>
        {recipe && (
          <>
            <span className="text-silk-3">For a real app</span>
            <span>
              <A href={recipeHref(recipe.id)}>
                Recipe {String(recipe.number).padStart(2, "0")}: {recipe.title}
              </A>
              , the same kind of screen with its tests, ready to copy
            </span>
          </>
        )}
      </div>

      <details className="mt-6 rounded-xl border border-white/[0.07] bg-white/[0.02] px-5 py-3">
        <summary className="cursor-pointer text-[14px] font-medium text-silk-2 select-none">The JavaScript it compiles to</summary>
        <P className="mt-3">
          A development build of <C>{file}</C>, as <C>spidder dev</C> serves it. Each value that changes has its own
          small update, and nothing else is ever rewritten.
        </P>
        <CodeBlock code={compiled.trimEnd()} lang="javascript" title={`${example.id}.js`} />
      </details>
    </>
  );
}
