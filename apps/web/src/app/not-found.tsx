import type { Metadata } from "next";
import Link from "next/link";
import { SpiderMark } from "@/components/brand/SpiderMark";
import { Footer } from "@/components/site/Footer";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist.",
};

const secondary =
  "flex h-11 items-center rounded-xl border border-white/10 px-5 text-[14px] text-silk-2 hover:border-white/20 hover:text-silk";

/** Any address the site has no page for, and every `notFound()` in the routes. */
export default function NotFound() {
  return (
    <>
      <main id="main" tabIndex={-1} className="relative isolate flex min-h-[80vh] items-center overflow-hidden pt-32 pb-24 scroll-mt-20">
        <div aria-hidden className="absolute inset-0 -z-10 bg-grid [mask-image:radial-gradient(60%_60%_at_50%_30%,black,transparent)]" />
        <div className="mx-auto max-w-2xl px-5 text-center">
          <SpiderMark className="mx-auto h-14 w-auto drop-shadow-[0_0_24px_rgba(228,12,28,0.5)]" />
          <p className="eyebrow mt-8">404</p>
          <h1 className="mt-4 text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance">
            This page doesn&apos;t exist
          </h1>
          <p className="mt-5 text-[16.5px] leading-relaxed text-silk-2">
            The link may be mistyped, or the page may have moved. One of these should get you back on track.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="flex h-11 items-center rounded-xl bg-venom px-5 text-[14px] font-medium text-on-venom hover:bg-[#f0182a]"
            >
              Home
            </Link>
            <Link href="/docs" className={secondary}>
              Docs
            </Link>
            <Link href="/docs/learn" className={secondary}>
              Learn
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
