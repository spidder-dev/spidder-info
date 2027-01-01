import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CopyCommand } from "@/components/site/CopyCommand";
import { Reveal } from "@/components/site/Reveal";
import { readDemo } from "@/lib/demos";
import { highlight, lineOf } from "@/lib/highlight";
import { site } from "@/lib/site";
import { HangingSpider } from "./HangingSpider";
import { HeroDemo } from "./HeroDemo";
import { WebBackdrop } from "./WebBackdrop";

export async function Hero() {
  const [py, js] = await Promise.all([readDemo("spidder/hero_counter.py"), readDemo("public/live/hero_counter.js")]);
  const pyLine = lineOf(py, 'f"Clicks: {count}"');
  const jsLine = lineOf(js, "__rt.effect(");
  const [pyHtml, jsHtml] = await Promise.all([highlight(py, "python", [pyLine]), highlight(js, "javascript", [jsLine])]);
  // "0.17" from "0.17.0": the chip names the release, not its patch.
  const minor = site.version.split(".").slice(0, 2).join(".");

  return (
    <section className="relative isolate overflow-hidden pt-36 pb-24 sm:pt-44">
      <WebBackdrop className="absolute inset-0 -z-10 h-full w-full [mask-image:radial-gradient(120%_85%_at_50%_0%,black_35%,transparent_80%)]" />
      <div
        aria-hidden
        className="absolute top-[-30%] left-1/2 -z-10 h-[620px] w-[980px] -translate-x-1/2 rounded-full bg-venom/[0.14] blur-[140px]"
      />
      <HangingSpider />

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <Reveal>
            <Link
              href={site.latest.href}
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] py-1 pr-3 pl-1 text-[13px] text-silk-2 backdrop-blur transition-colors hover:border-white/20"
            >
              <span className="rounded-full bg-venom/15 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-venom-bright">
                {site.status}
              </span>
              <span className="sm:hidden">
                {minor}: {site.latest.short}
              </span>
              <span className="hidden sm:inline">
                {minor} shipped: {site.latest.long}
              </span>
              <ArrowRight className="size-3.5 text-silk-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 className="mt-8 text-[clamp(2.2rem,6vw,82px)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance">
              <span className="mb-4 block text-[clamp(1.05rem,1.9vw,1.4rem)] leading-snug font-medium tracking-[-0.015em] text-silk-2">
                {site.category}
              </span>{" "}
              Web UIs in Python.
              <br />
              Updated <span className="text-venom-bright">surgically</span>.
            </h1>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="mt-7 max-w-2xl text-[17px] leading-relaxed text-pretty text-silk-2 sm:text-lg">
              spidder is a Python frontend framework: build web UIs in the Python you already know. It compiles them
              ahead of time to JavaScript
              that updates <span className="text-silk">exactly the node that changed</span>. No virtual DOM. No Python
              interpreter shipped to the browser.
            </p>
          </Reveal>

          <Reveal delay={0.24} className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
            <Link
              href="/docs/quick-start"
              className="group flex h-11 items-center gap-2 rounded-xl bg-venom px-5 text-[14px] font-medium text-on-venom shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset,0_10px_30px_-10px_rgba(228,12,28,0.7)] transition-colors hover:bg-[#f0182a]"
            >
              Get started
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <CopyCommand command={site.install} />
          </Reveal>
        </div>

        <Reveal delay={0.32} y={40} className="mx-auto mt-20 max-w-5xl">
          <HeroDemo
            python={{ file: "hero_counter.py", html: pyHtml, hitLine: pyLine }}
            compiled={{ file: "hero_counter.js", html: jsHtml, hitLine: jsLine }}
          />
        </Reveal>
      </div>
    </section>
  );
}
