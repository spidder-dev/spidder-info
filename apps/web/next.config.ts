import path from "node:path";
import type { NextConfig } from "next";

/** Where the Express API runs. The site proxies /api/* to it, so the browser never needs CORS. */
const apiOrigin = process.env.API_ORIGIN ?? "http://localhost:4000";
/** Where Umami runs, when the site counts visits (see the README, Analytics). Unset: no /stats. */
const analyticsOrigin = process.env.ANALYTICS_ORIGIN;

const nextConfig: NextConfig = {
  // The Docker image (see Dockerfile) runs the standalone server; `next start` locally doesn't need it.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // The repository root, so the standalone build traces files across the pnpm workspace.
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // www.spidder.in, or any www. address, goes to the same page without www: one
  // address per page, for search engines and the visit counter.
  async redirects() {
    return [
      // How it works moved into the docs; keep old links and search results working.
      { source: "/how-it-works", destination: "/docs/how-it-works", permanent: true },
      // The examples became Learn's practice projects. The browser keeps a #team on the way.
      { source: "/examples", destination: "/docs/learn/practice", permanent: true },
      { source: "/examples/:id", destination: "/docs/learn/practice/:id", permanent: true },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www\\.(?<host>.+)" }],
        destination: "https://:host/:path*",
        permanent: true,
      },
    ];
  },
  // The demo apps in /live are shown inside the site's own pages. Without this, search engines list them as pages
  // and follow the links inside them, to addresses only the app itself can open.
  async headers() {
    return [{ source: "/live/:page(.*\\.html)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiOrigin}/api/:path*` },
      // The visit counter's script and the endpoint it reports to, served from this site.
      ...(analyticsOrigin
        ? [
            { source: "/stats/script.js", destination: `${analyticsOrigin}/script.js` },
            { source: "/stats/api/send", destination: `${analyticsOrigin}/api/send` },
          ]
        : []),
    ];
  },
};

export default nextConfig;
