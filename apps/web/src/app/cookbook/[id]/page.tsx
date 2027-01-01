import { AlertTriangle, ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Inline } from "@/components/changelog/Blocks";
import { PlannedRecipe, RecipeCard } from "@/components/cookbook/RecipeCard";
import { RecipeDemo } from "@/components/cookbook/RecipeDemo";
import { RecipeNav } from "@/components/cookbook/RecipeNav";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { C, P } from "@/components/docs/prose";
import { Report } from "@/components/sections/ErrorTerminal";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/StructuredData";
import { categoryOf, linesOf, readyRecipes, recipeHref, recipes, type ReadyRecipe } from "@/lib/cookbook";
import { readDemo } from "@/lib/demos";
import { allExamples, practiceHref } from "@/lib/examples";
import { pageMetadata, plainText, shorten } from "@/lib/metadata";
import { recipeTitle } from "@/lib/search-titles";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return readyRecipes.map((r) => ({ id: r.id }));
}

function find(id: string): ReadyRecipe | undefined {
  return readyRecipes.find((r) => r.id === id);
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const recipe = find((await params).id);
  if (!recipe) notFound();
  return pageMetadata({
    title: recipeTitle(recipe.id, recipe.title),
    description: shorten(plainText(`${recipe.summary} ${recipe.ready.intro}`)),
    path: recipeHref(recipe.id),
  });
}

function kb(bytes: number) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/** test_shows_no_errors_before_you_start → "Shows no errors before you start". */
function testName(name: string) {
  const words = name.replace(/^test_/, "").replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const sections = [
  { id: "how-it-works", label: "How it works" },
  { id: "variations", label: "Variations" },
  { id: "pitfalls", label: "Pitfalls" },
  { id: "keyboard", label: "Keyboard" },
  { id: "test-it", label: "Test it" },
  { id: "run-it", label: "Run it yourself" },
];

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mt-16 mb-2 scroll-mt-40 text-[24px] font-semibold tracking-[-0.025em] text-silk first:mt-0">
      <a href={`#${id}`} className="hover:text-silk-2">
        {children}
      </a>
    </h2>
  );
}

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const recipe = find((await params).id);
  if (!recipe) notFound();
  const { ready } = recipe;
  const folder = `spidder/cookbook/${recipe.id}`;
  const live = `public/live/cookbook/${recipe.id}`;

  const [source, testSource, testRun, sizeJson, serverSource, ...mistakes] = await Promise.all([
    readDemo(`${folder}/app.py`),
    readDemo(`${folder}/test_app.py`),
    readDemo(`${live}/test.txt`),
    readDemo(`${live}/size.json`),
    ready.server ? readDemo(`${folder}/server.py`) : Promise.resolve(""),
    ...ready.pitfalls.map((p) => (p.mistake ? readDemo(`${live}/mistakes/${p.mistake}.txt`) : Promise.resolve(""))),
  ]);
  const files = await Promise.all((ready.files ?? []).map(async (name) => ({ name, source: await readDemo(`${folder}/${name}`) })));
  const size: { js: number; css: number } = JSON.parse(sizeJson);
  const lines = source.trimEnd().split("\n").length;
  const tests = [...testSource.matchAll(/^def (test_\w+)/gm)].map((m) => m[1]);
  const category = categoryOf(recipe.category);
  const terminal = `$ spidder test\n${testRun.trimEnd()}`;

  const i = readyRecipes.findIndex((r) => r.id === recipe.id);
  const prev = readyRecipes[i - 1];
  const next = readyRecipes[i + 1];
  const related = ready.related.map((id) => recipes.find((r) => r.id === id)!);
  const example = allExamples.find((e) => e.recipe === recipe.id);

  return (
    <>
      <Breadcrumbs path={recipeHref(recipe.id)} name={recipe.title} />
      <main id="main" tabIndex={-1} className="relative isolate overflow-x-clip pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div aria-hidden className="absolute top-[-280px] left-1/2 -z-10 h-[460px] w-[820px] -translate-x-1/2 rounded-full bg-venom/[0.10] blur-[130px]" />

        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <RecipeNav category={category} prev={prev} next={next} position={i + 1} total={readyRecipes.length} />

          <header className="mt-6 max-w-3xl">
            <p className="eyebrow">Recipe {String(recipe.number).padStart(2, "0")}</p>
            <h1 className="mt-3 text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] font-semibold tracking-[-0.04em] text-balance">{recipe.title}</h1>
            <p className="mt-4 text-[16.5px] leading-relaxed text-pretty text-silk-2">
              <Inline text={ready.intro} />
            </p>
            <dl className="mt-6 flex flex-wrap gap-2 text-[12.5px]">
              {[
                ["Level", recipe.level],
                ["Python", `${lines} lines`],
                ["JavaScript", `${kb(size.js)} gzipped`],
                ["Tests", `${tests.length} passing`],
              ].map(([term, value]) => (
                <div key={term} className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-3 py-1">
                  <dt className="text-silk-3">{term}</dt>
                  <dd className="font-medium text-silk">{value}</dd>
                </div>
              ))}
            </dl>
            {example && (
              <p className="mt-5 text-[14px] leading-relaxed text-silk-2">
                New to these ideas? The{" "}
                <Link href={practiceHref(example.id)} className="text-silk underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-venom-bright">
                  {example.title}
                </Link>{" "}
                practice project teaches them step by step, with tasks to do yourself.
              </p>
            )}
          </header>

          <div className="mt-10">
            <RecipeDemo
              title={recipe.title}
              page={`/live/cookbook/${recipe.id}/app/${ready.router ? "frame.html#/" : "index.html"}`}
              router={ready.router}
              height={ready.frameHeight}
              source={source}
              file={`/live/cookbook/${recipe.id}/app.py`}
              code={<CodeBlock code={source} lang="python" title="app.py" className="my-0 rounded-none border-0" />}
              files={files.map((f) => ({
                name: f.name,
                code: <CodeBlock code={f.source} lang="python" title={f.name} className="my-0 rounded-none border-0" />,
              }))}
              tests={
                <>
                  <CodeBlock code={testSource} lang="python" title="test_app.py" className="my-0 rounded-none border-0" />
                  <CodeBlock code={terminal} lang="bash" title="Terminal" className="my-0 rounded-none border-x-0 border-b-0" />
                </>
              }
              server={
                ready.server ? <CodeBlock code={serverSource} lang="python" title="server.py" className="my-0 rounded-none border-0" /> : undefined
              }
            />
            <p className="mt-3 text-[12.5px] text-silk-3">
              Built with <C>spidder build</C> from spidder {site.version}. The {kb(size.js)} is everything the page loads to run it,
              spidder&apos;s runtime and spidder.ui included, plus {kb(size.css)} of CSS.
            </p>
          </div>

          <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_200px] xl:gap-16">
            <article className="min-w-0 max-w-[760px]">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="text-silk-3">Uses</span>
                {ready.uses.map((u) => (
                  <Link
                    key={u.href}
                    href={u.href}
                    className="rounded-full border border-white/10 px-2.5 py-0.5 text-silk-2 transition-colors hover:border-venom/50 hover:text-silk"
                  >
                    {u.label}
                  </Link>
                ))}
              </div>

              <SectionTitle id="how-it-works">How it works</SectionTitle>
              <P>The parts worth reading closely, with their line numbers in <C>app.py</C>.</P>
              <ol className="mt-8 flex flex-col gap-12">
                {ready.keyLines.map((k, n) => {
                  const { start, end } = linesOf(source, k);
                  const excerpt = source.split("\n").slice(start - 1, end).join("\n");
                  return (
                    <li key={k.title} className="relative pl-11">
                      <span className="absolute top-0 left-0 flex size-7 items-center justify-center rounded-lg border border-white/10 bg-ink-850 font-mono text-[12px] text-silk">
                        {n + 1}
                      </span>
                      <h3 className="pt-0.5 text-[17px] font-semibold tracking-tight text-silk">{k.title}</h3>
                      <p className="mt-2 text-[15px] leading-[1.7] text-pretty text-silk-2">
                        <Inline text={k.text} />
                      </p>
                      <CodeBlock code={excerpt} lang="python" start={start} title={`app.py · lines ${start}–${end}`} className="mt-4 mb-0" />
                    </li>
                  );
                })}
              </ol>

              <SectionTitle id="variations">Variations</SectionTitle>
              <P>Changes you are likely to want, each tried against the recipe before it was written here.</P>
              {ready.variations.map((v) => (
                <section key={v.title} className="mt-8">
                  <h3 className="text-[17px] font-semibold tracking-tight text-silk">{v.title}</h3>
                  <p className="mt-2 text-[15px] leading-[1.7] text-pretty text-silk-2">
                    <Inline text={v.text} />
                  </p>
                  <CodeBlock code={v.code} lang={v.lang ?? "python"} className="mt-4 mb-0" />
                </section>
              ))}

              <SectionTitle id="pitfalls">Pitfalls</SectionTitle>
              <P>Mistakes people make with this pattern. Where the compiler catches one, this is its real message.</P>
              <div className="mt-6 flex flex-col gap-5">
                {ready.pitfalls.map((p, n) => (
                  <section key={p.title} className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.04] p-5">
                    <h3 className="flex items-center gap-2.5 text-[15.5px] font-semibold text-silk">
                      <AlertTriangle aria-hidden className="size-4 shrink-0 text-amber-400" />
                      {p.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-[1.7] text-pretty text-silk-2">
                      <Inline text={p.text} />
                    </p>
                    {p.mistake && (
                      <div className="keep-dark mt-4 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#07070a] px-4 py-3.5 font-mono text-[12.5px] leading-[1.7]" data-lenis-prevent-horizontal>
                        <div className="text-silk-3">
                          <span className="text-venom-bright">$</span> spidder {p.mistake}.py
                        </div>
                        <pre className="mt-1.5 whitespace-pre-wrap">
                          <Report text={mistakes[n].trimEnd()} />
                        </pre>
                      </div>
                    )}
                    {p.fix && (
                      <>
                        <p className="mt-4 text-[12px] font-medium tracking-[0.08em] text-emerald-300 uppercase">Instead</p>
                        <CodeBlock code={p.fix} lang="python" numbers={false} className="mt-2 mb-0" />
                      </>
                    )}
                  </section>
                ))}
              </div>

              <SectionTitle id="keyboard">Keyboard</SectionTitle>
              <P>Everything works without a mouse, with the keys people expect.</P>
              <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.08]">
                <table className="w-full border-collapse text-left text-[14px]">
                  <thead className="bg-white/[0.03]">
                    <tr>
                      <th className="border-b border-white/[0.08] px-4 py-2.5 text-[12px] font-medium tracking-wide text-silk-3 uppercase">Keys</th>
                      <th className="border-b border-white/[0.08] px-4 py-2.5 text-[12px] font-medium tracking-wide text-silk-3 uppercase">What happens</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ready.keyboard.map((k) => (
                      <tr key={k.action} className="border-b border-white/[0.05] last:border-b-0">
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          {k.keys.map((key, j) => (
                            <span key={key}>
                              {j > 0 && <span className="mx-1 text-silk-3">+</span>}
                              <kbd className="rounded-md border border-white/15 border-b-white/25 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[12px] text-silk">
                                {key}
                              </kbd>
                            </span>
                          ))}
                        </td>
                        <td className="px-4 py-2.5 text-silk-2">{k.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <SectionTitle id="test-it">Test it</SectionTitle>
              <P>
                <C>test_app.py</C>, in the Tests tab above, drives the form the way a person would, in a real browser:
              </P>
              <ul className="my-4 flex flex-col gap-1.5 text-[15px] text-silk-2">
                {tests.map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <span aria-hidden className="size-1.5 rounded-full bg-emerald-400" />
                    {testName(t)}
                  </li>
                ))}
              </ul>
              <P>Its run, from when this page was built:</P>
              <CodeBlock code={terminal} lang="bash" title="Terminal" className="mt-4" />

              <SectionTitle id="run-it">Run it yourself</SectionTitle>
              <ol className="mt-6 flex flex-col gap-4 text-[15px] leading-[1.7] text-silk-2">
                {[
                  <>
                    Install spidder: <C>{site.install}</C>.
                  </>,
                  <>
                    Save the code as <C>app.py</C>, with the Download button above, and the tests beside it as <C>test_app.py</C>.
                  </>,
                  ...files.map((f) => (
                    <>
                      Save the {f.name} tab as <C>{f.name}</C>, beside them.
                    </>
                  )),
                  ...(ready.server
                    ? [
                        <>
                          Save the Server tab as <C>server.py</C>. Install what it needs, <C>pip install fastapi uvicorn</C>, and start it
                          in a terminal of its own: <C>uvicorn server:app --port 8001</C>.
                        </>,
                        <>
                          Run <C>spidder dev app.py --api http://127.0.0.1:8001</C> and open the address it prints. The app&apos;s requests
                          to <C>/api/...</C> go to your server. Change something and save: the page reloads with it.
                        </>,
                      ]
                    : [
                        <>
                          Run <C>spidder dev app.py</C> and open the address it prints. Change something and save: the page reloads with
                          it.
                        </>,
                      ]),
                  <>
                    Run <C>spidder test</C> to check it still works{ready.server ? <>: the tests stand in for the server with <C>mock_fetch</C>, so they need none</> : null}, and{" "}
                    <C>spidder build app.py</C> when it&apos;s ready to put online.
                  </>,
                ].map((step, n) => (
                  <li key={n} className="flex gap-3.5">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-white/10 font-mono text-[11.5px] text-silk">
                      {n + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </article>

            <aside className="hidden lg:block">
              <nav aria-label="On this page" className="sticky top-40">
                <p className="text-[11px] font-medium tracking-[0.12em] text-silk-3 uppercase">On this page</p>
                <ul className="mt-3 flex flex-col border-l border-white/[0.07]">
                  {sections.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-1.5 pl-3 text-[13px] text-silk-3 transition-colors hover:border-white/25 hover:text-silk-2">
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>
          </div>

          <section aria-labelledby="related" className="mt-20 border-t border-white/[0.06] pt-12">
            <h2 id="related" className="text-[20px] font-semibold tracking-tight text-silk">
              Related recipes
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.id}>{r.ready ? <RecipeCard recipe={r} /> : <PlannedRecipe recipe={r} />}</li>
              ))}
            </ul>
          </section>

          <nav aria-label="Recipes" className="mt-12 grid gap-3 sm:grid-cols-2">
            {prev ? (
              <Link href={recipeHref(prev.id)} className="group rounded-xl border border-white/[0.07] p-4 hover:border-white/20">
                <span className="flex items-center gap-1.5 text-[12px] text-silk-3">
                  <ArrowLeft className="size-3.5" /> Previous recipe
                </span>
                <span className="mt-1 block text-[15px] font-medium text-silk-2 group-hover:text-silk">{prev.title}</span>
              </Link>
            ) : (
              <Link href="/cookbook" className="group rounded-xl border border-white/[0.07] p-4 hover:border-white/20">
                <span className="flex items-center gap-1.5 text-[12px] text-silk-3">
                  <ArrowLeft className="size-3.5" /> Back to
                </span>
                <span className="mt-1 block text-[15px] font-medium text-silk-2 group-hover:text-silk">All recipes</span>
              </Link>
            )}
            {next ? (
              <Link href={recipeHref(next.id)} className="group rounded-xl border border-venom/30 bg-venom/[0.05] p-4 text-right hover:border-venom/60">
                <span className="flex items-center justify-end gap-1.5 text-[12px] text-venom-bright">
                  Next recipe <ArrowRight className="size-3.5" />
                </span>
                <span className="mt-1 block text-[15px] font-medium text-silk">{next.title}</span>
              </Link>
            ) : (
              <Link href="/cookbook" className="group rounded-xl border border-venom/30 bg-venom/[0.05] p-4 text-right hover:border-venom/60">
                <span className="flex items-center justify-end gap-1.5 text-[12px] text-venom-bright">
                  That was the last one <ArrowRight className="size-3.5" />
                </span>
                <span className="mt-1 block text-[15px] font-medium text-silk">All recipes</span>
              </Link>
            )}
          </nav>
        </div>
      </main>
      <Footer />
    </>
  );
}
