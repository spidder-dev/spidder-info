import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { SocialIcon } from "@/components/brand/SocialIcon";
import { WatchVideoButton } from "@/components/site/VideoPopup";
import { founder, site, socials } from "@/lib/site";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/docs/how-it-works", label: "How it works" },
      { href: "/#python", label: "Python" },
      { href: "/benchmarks", label: "Benchmarks" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/docs/learn", label: "Course" },
      { href: "/docs/learn/practice", label: "Practice projects" },
      { href: "/docs", label: "Docs" },
      { href: "/components", label: "Components" },
      { href: "/cookbook", label: "Cookbook" },
    ],
  },
  {
    title: "Project",
    links: [
      { href: "/about", label: "About" },
      { href: "/#roadmap", label: "Roadmap" },
      { href: "/changelog", label: "Changelog" },
      { href: "/#tradeoffs", label: "Trade-offs" },
      { href: "/#waitlist", label: "Get updates" },
      { href: site.pypi, label: "PyPI" },
      { href: site.github, label: "GitHub" },
      { href: site.discord, label: "Discord" },
      { href: site.componentsRepo, label: "Contribute components" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06]">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-16 pb-10 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Wordmark className="h-7 w-auto text-silk" />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-silk-3">
            Build web interfaces in pure Python, compiled ahead of time to surgical DOM updates.
          </p>
          <ul className="mt-6 flex items-center gap-4">
            {socials.map((s) => (
              <li key={s.name}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`spidder on ${s.label}`}
                  title={`spidder on ${s.label}`}
                  className="block text-silk opacity-85 transition hover:-translate-y-0.5 hover:opacity-100"
                >
                  <SocialIcon name={s.name} className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="text-[12px] font-medium tracking-wide text-silk-3 uppercase">{col.title}</h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-[14px] text-silk-2 transition-colors hover:text-silk">
                    {link.label}
                  </Link>
                </li>
              ))}
              {col.title === "Product" && (
                <li>
                  <WatchVideoButton className="cursor-pointer text-[14px] text-silk-2 transition-colors hover:text-silk">
                    Watch the video
                  </WatchVideoButton>
                </li>
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-white/[0.06] px-5 py-6 text-[12.5px] text-silk-3 sm:flex-row sm:justify-between sm:px-8">
        <span>
          © {2026} spidder. MIT licensed. Founded by{" "}
          <Link href="/about" className="text-silk-2 transition-colors hover:text-silk">
            {founder.name}
          </Link>
          .
        </span>
        <span>{site.status}. Not ready for production yet.</span>
      </div>
      {/* The wordmark, set huge and faint, as the page's last word. */}
      <div aria-hidden className="pointer-events-none mx-auto -mb-[3.2vw] max-w-6xl px-5 opacity-[0.06] select-none sm:px-8">
        <Wordmark className="h-auto w-full text-white" />
      </div>
    </footer>
  );
}
