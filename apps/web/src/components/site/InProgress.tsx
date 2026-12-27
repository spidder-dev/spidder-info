import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { SpiderLogo } from "@/components/brand/SpiderLogo";
import { Footer } from "./Footer";

/** A page that exists so the nav has no dead links, and says plainly that it's not written yet. */
export function InProgress({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <>
      <main id="main" tabIndex={-1} className="relative isolate flex min-h-[80vh] items-center overflow-hidden pt-32 pb-24 scroll-mt-20">
        <div aria-hidden className="absolute inset-0 -z-10 bg-grid [mask-image:radial-gradient(60%_60%_at_50%_30%,black,transparent)]" />
        <div className="mx-auto max-w-2xl px-5 text-center">
          <SpiderLogo className="text-silk mx-auto h-14 w-auto drop-shadow-[0_0_24px_rgba(228,12,28,0.5)]" />
          <p className="eyebrow mt-8">{eyebrow}</p>
          <h1 className="mt-4 text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance">
            {title}
          </h1>
          <div className="mt-5 text-[16.5px] leading-relaxed text-silk-2">{children}</div>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/#waitlist"
              className="flex h-11 items-center rounded-xl bg-venom px-5 text-[14px] font-medium text-on-venom hover:bg-[#f0182a]"
            >
              Get updates when it&apos;s ready
            </Link>
            <Link
              href="/"
              className="flex h-11 items-center gap-2 rounded-xl border border-white/10 px-5 text-[14px] text-silk-2 hover:border-white/20 hover:text-silk"
            >
              <ArrowLeft className="size-4" />
              Back to the overview
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
