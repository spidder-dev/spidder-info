import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Nav } from "@/components/site/Nav";
import { SkipLink } from "@/components/site/SkipLink";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { VideoPopup } from "@/components/site/VideoPopup";
import { THEME_KEY } from "@/lib/theme";
import { site } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  // Makes the preview image and other links in <head> absolute, as link previews need.
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.category}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    type: "website",
    siteName: site.name,
  },
  // X shows the large preview image only with this card.
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#050507",
};

/** Umami's ID for spidder.in, set when the site is built for production. Unset: no tracker. */
const analyticsWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

/** Runs before the page draws, so a visitor who chose light mode never sees a flash of dark. */
const applySavedTheme = `try{if(localStorage.getItem(${JSON.stringify(THEME_KEY)})==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySavedTheme }} />
        {analyticsWebsiteId && (
          // Counts visits without cookies; skips browsers that send Do Not Track.
          <script
            defer
            src="/stats/script.js"
            data-website-id={analyticsWebsiteId}
            data-host-url="/stats"
            data-domains="spidder.in"
            data-do-not-track="true"
          />
        )}
      </head>
      <body className="min-h-dvh">
        <SkipLink />
        <SmoothScroll />
        <Nav />
        {children}
        <VideoPopup />
      </body>
    </html>
  );
}
