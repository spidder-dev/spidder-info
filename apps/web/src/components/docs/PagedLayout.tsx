import clsx from "clsx";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/StructuredData";
import { PagedMobileNav, PagedSidebar, type PagedToc } from "./PagedNav";

/**
 * One page of a set read in order (the docs, the practice projects, the changelog): the list of pages
 * beside it, its title, and Previous and Next at the bottom, as the tutorial's chapters have.
 */
export function PagedLayout({
  toc,
  current,
  eyebrow,
  title,
  hero,
  wide = false,
  children,
}: {
  toc: PagedToc;
  /** This page's href, as the toc has it. */
  current: string;
  eyebrow: ReactNode;
  title: ReactNode;
  /** A big header above the page, for the first page of a set. The title then sits under it, smaller. */
  hero?: ReactNode;
  /** Let the page use the full width beside the sidebar, for a live demo next to its text. */
  wide?: boolean;
  children: ReactNode;
}) {
  const all = toc.flatMap((g) => g.items);
  const i = all.findIndex((item) => item.href === current);
  if (i === -1) throw new Error(`PagedLayout: ${current} is not in the toc`);
  const prev = all[i - 1];
  const next = all[i + 1];
  const Title = hero ? "h2" : "h1";

  return (
    <>
      <Breadcrumbs path={current} name={all[i].label} />
      <main id="main" tabIndex={-1} className="relative isolate overflow-x-clip pt-32 pb-24 scroll-mt-20 sm:pt-36">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
        <div aria-hidden className="absolute top-[-280px] left-1/2 -z-10 h-[460px] w-[820px] -translate-x-1/2 rounded-full bg-venom/[0.10] blur-[130px]" />

        <div className={clsx("mx-auto px-5 sm:px-8", wide ? "max-w-[1440px]" : "max-w-6xl")}>
          {hero && <header className="mb-14 max-w-3xl">{hero}</header>}

          <div className={clsx("grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)]", !wide && "xl:gap-16")}>
            <PagedSidebar toc={toc} current={current} />

            <article className={clsx("min-w-0", !wide && "max-w-[760px]")}>
              <PagedMobileNav toc={toc} current={current} />

              <header>
                <p className="eyebrow">{eyebrow}</p>
                <Title className="mt-3 text-[clamp(1.9rem,4vw,2.7rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-balance">
                  {title}
                </Title>
              </header>

              <div className="mt-6">{children}</div>

              <nav aria-label="Pages" className="mt-16 grid gap-3 border-t border-white/[0.06] pt-10 sm:grid-cols-2">
                {prev ? (
                  <Link href={prev.href} className="group rounded-xl border border-white/[0.07] p-4 hover:border-white/20">
                    <span className="flex items-center gap-1.5 text-[12px] text-silk-3">
                      <ArrowLeft className="size-3.5" /> Previous
                    </span>
                    <span className="mt-1 block text-[15px] font-medium text-silk-2 group-hover:text-silk">{prev.label}</span>
                  </Link>
                ) : (
                  <span className="hidden sm:block" />
                )}
                {next && (
                  <Link
                    href={next.href}
                    className="group rounded-xl border border-venom/30 bg-venom/[0.05] p-4 text-right hover:border-venom/60"
                  >
                    <span className="flex items-center justify-end gap-1.5 text-[12px] text-venom-bright">
                      Next <ArrowRight className="size-3.5" />
                    </span>
                    <span className="mt-1 block text-[15px] font-medium text-silk">{next.label}</span>
                  </Link>
                )}
              </nav>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
