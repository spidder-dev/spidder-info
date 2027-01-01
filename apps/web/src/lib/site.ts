/** Facts about spidder that the site states. Keep them true. */
export const site = {
  name: "spidder",
  /** What spidder is, in the words people search for: the page title starts with it. */
  category: "Python frontend framework",
  tagline: "Web UIs in Python. Updated surgically.",
  description:
    "A Python frontend framework: build web UIs in pure Python. spidder compiles them ahead of time to JavaScript that updates exactly the DOM node that changed. No virtual DOM, no Python interpreter in the browser.",
  status: "Pre-alpha",
  /** Where the site is served. Links shared elsewhere, the sitemap and robots.txt are made from it. */
  url: "https://spidder.in",
  /** The version on PyPI. */
  version: "0.24.11",
  /** The next release: what is on the compiler's main line but not on PyPI yet. */
  nextVersion: "0.24.11",
  /**
   * The chip above the landing page's headline: what the version above
   * shipped. Change it with the version, or it goes on naming an old one.
   */
  latest: {
    short: "Click the page, see the Python",
    long: "Click any part of your page and see the line of Python that makes it",
    href: "/changelog/0.24.0",
  },
  install: "pip install spidder",
  pypi: "https://pypi.org/project/spidder/",
  /** The organization's public page. */
  githubOrg: "https://github.com/spidder-dev",
  /** Public: where spidder.ui's components are developed, one file each. */
  componentsRepo: "https://github.com/spidder-dev/components",
  /** The community server. A permanent invite: it never expires. */
  discord: "https://discord.gg/Gth6aVUfzR",
  /** Public: this site's own repository. */
  siteRepo: "https://github.com/spidder-dev/spidder-info",
  /** Public: the compiler's repository, where spidder itself is developed. */
  github: "https://github.com/spidder-dev/spidder",
  /** The benchmark behind /benchmarks: the apps, the test and every run. */
  benchmarkRepo: "https://github.com/spidder-dev/python-ui-benchmark",
  /** The VS Code extension on the Marketplace. */
  vscode: "https://marketplace.visualstudio.com/items?itemName=spidder.spidder",
  /** The same extension on Open VSX, for Cursor, VSCodium and other editors that install from there. */
  openVsx: "https://open-vsx.org/extension/spidder/spidder",
  /** Public: the VS Code extension's repository. */
  vscodeRepo: "https://github.com/spidder-dev/vscode",
};

/** Who founded spidder. The name is written the same everywhere, so that search engines see one person. */
export const founder = {
  name: "Raj Kumar",
  role: "Founder",
  photo: "/about/raj-kumar.jpg",
  email: "thecodeheist01@gmail.com",
  links: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/raj-kumar-54225532a/" },
    { label: "GitHub", href: "https://github.com/TheCodeHeist-Coder" },
    { label: "X", href: "https://x.com/CodeHeistCoder" },
  ],
} as const;

/** spidder's accounts, in the order the footer shows them. Every handle is spidderdev. */
export const socials = [
  { name: "discord", label: "Discord", href: site.discord },
  { name: "x", label: "X", href: "https://x.com/spidderdev" },
  { name: "youtube", label: "YouTube", href: "https://www.youtube.com/@spidderdev" },
  { name: "instagram", label: "Instagram", href: "https://www.instagram.com/spidderdev" },
  { name: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/company/spidderdev" },
  { name: "reddit", label: "Reddit", href: "https://www.reddit.com/r/spidder" },
] as const;

export const nav = [
  { href: "/docs/learn", label: "Learn" },
  { href: "/docs", label: "Docs" },
  { href: "/components", label: "Components" },
  { href: "/cookbook", label: "Cookbook" },
  { href: "/changelog", label: "Changelog" },
];
