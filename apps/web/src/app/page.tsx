import type { Metadata } from "next";
import { Compare } from "@/components/sections/Compare";
import { CompilerErrors } from "@/components/sections/CompilerErrors";
import { Hero } from "@/components/sections/hero/Hero";
import { Learn } from "@/components/sections/Learn";
import { Pipeline } from "@/components/sections/Pipeline";
import { Principles } from "@/components/sections/Principles";
import { PythonIdioms } from "@/components/sections/PythonIdioms";
import { Roadmap } from "@/components/sections/Roadmap";
import { Tradeoffs } from "@/components/sections/Tradeoffs";
import { Waitlist } from "@/components/sections/Waitlist";
import { Footer } from "@/components/site/Footer";
import { SiteFacts } from "@/components/site/StructuredData";
import { site } from "@/lib/site";

/** The homepage keeps the site's own title and description, and states its address. */
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: "/",
    type: "website",
    siteName: site.name,
  },
};

export default function Home() {
  return (
    <>
      <SiteFacts />
      <main id="main" tabIndex={-1} className="scroll-mt-20">
        <Hero />
        <Compare />
        <Principles />
        <Pipeline />
        <PythonIdioms />
        <CompilerErrors />
        <Tradeoffs />
        <Roadmap />
        <Learn />
        <Waitlist />
      </main>
      <Footer />
    </>
  );
}
