import type { Metadata } from "next";
import { CompilerErrors } from "@/components/sections/CompilerErrors";
import { Hero } from "@/components/sections/hero/Hero";
import { LaunchVideo } from "@/components/sections/LaunchVideo";
import { Learn } from "@/components/sections/Learn";
import { Lists } from "@/components/sections/Lists";
import { Pipeline } from "@/components/sections/Pipeline";
import { Principles } from "@/components/sections/Principles";
import { PythonIdioms } from "@/components/sections/PythonIdioms";
import { Roadmap } from "@/components/sections/Roadmap";
import { Tradeoffs } from "@/components/sections/Tradeoffs";
import { Waitlist } from "@/components/sections/Waitlist";
import { Footer } from "@/components/site/Footer";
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
      <main id="main" tabIndex={-1} className="scroll-mt-20">
        <Hero />
        <LaunchVideo />
        <Principles />
        <Pipeline />
        <PythonIdioms />
        <CompilerErrors />
        <Lists />
        <Tradeoffs />
        <Roadmap />
        <Learn />
        <Waitlist />
      </main>
      <Footer />
    </>
  );
}
