import { SpiderLogo } from "@/components/brand/SpiderLogo";
import { Reveal } from "@/components/site/Reveal";
import { WaitlistForm } from "./WaitlistForm";

export function Waitlist() {
  return (
    <section id="waitlist" className="relative scroll-mt-24 px-3 pb-28 sm:px-5 sm:pb-36">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-900 px-6 py-20 text-center sm:px-12 sm:py-24">
          <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(60%_70%_at_50%_100%,black,transparent)]" />
          <div
            aria-hidden
            className="absolute bottom-[-40%] left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-venom/25 blur-[120px]"
          />
          <div className="relative mx-auto max-w-xl">
            <SpiderLogo className="text-silk mx-auto h-20 w-auto drop-shadow-[0_0_28px_rgba(228,12,28,0.55)]" />
            <h2 className="mt-8 text-[clamp(2rem,4.6vw,3.25rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance">
              Hear when the next strand lands.
            </h2>
            <p className="mt-5 text-[16.5px] leading-relaxed text-silk-2">
              spidder is on PyPI now: <code className="font-mono text-[15px] text-silk">pip install spidder</code>. Leave
              your email and we&apos;ll write when a new version ships, with what changed and how to upgrade.
            </p>
            <WaitlistForm />
            <p className="mt-4 text-[13px] text-silk-3">
              Only release emails, nothing else. Every one has an unsubscribe link.
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
