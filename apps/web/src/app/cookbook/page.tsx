import type { Metadata } from "next";
import Link from "next/link";
import { CookbookBrowser } from "@/components/cookbook/CookbookBrowser";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/StructuredData";
import { categories, readyRecipes, recipes } from "@/lib/cookbook";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Cookbook: Python web app examples",
  description:
    "Copy-ready spidder apps for the screens every app needs: forms, data from a server, pages, dialogs and more. Each one runs live, with its tests.",
  path: "/cookbook",
});

export default function CookbookPage() {
  return (
    <>
      <Breadcrumbs path="/cookbook" name="Cookbook" />
      <main id="main" tabIndex={-1} className="relative isolate overflow-x-clip pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div aria-hidden className="absolute top-[-280px] left-1/2 -z-10 h-[460px] w-[820px] -translate-x-1/2 rounded-full bg-venom/[0.10] blur-[130px]" />

        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <header className="max-w-3xl">
            <p className="eyebrow">Cookbook</p>
            <h1 className="mt-4 text-[clamp(2.3rem,5.2vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance">
              The screens every app needs, ready to copy.
            </h1>
            <p className="mt-5 text-[17px] leading-relaxed text-pretty text-silk-2">
              Each recipe is a small, complete app in one Python file. It runs here as <code className="font-mono text-[0.9em] text-silk">spidder build</code>{" "}
              made it, comes with tests that pass, and explains the lines that matter and the mistakes to avoid.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-pretty text-silk-3">
              Recipes are patterns to copy into your app. To learn spidder first, start with the{" "}
              <Link href="/docs/learn" className="text-silk-2 underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-venom-bright">
                course
              </Link>
              : chapters that teach a few ideas at a time, with practice projects to build.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5 text-[12.5px]">
              <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-silk-2">spidder {site.version}</span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-silk-2">
                {recipes.length} recipes in {categories.length} topics
              </span>
              <span className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.06] px-2.5 py-1 text-emerald-300">
                {readyRecipes.length} ready, the rest on the way
              </span>
            </div>
          </header>

          <div className="mt-14">
            <CookbookBrowser />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
