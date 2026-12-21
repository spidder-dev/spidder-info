/** The written-up recipes of "App structure", by id: what each adds to its line in src/lib/cookbook.ts. */
import type { RecipeReady } from "@/lib/cookbook";

export const structure: Record<string, RecipeReady> = {
  "pages-with-menu": {
    exportName: "App",
    router: true,
    intro:
      "A workspace app with a sidebar: an overview, a sortable table of projects with a page for each, and the team. Each page has its own address, so Back, Forward, reloading and sharing a link all work, and the page changes without reloading. The sidebar marks where you are, a project's page keeps **Projects** marked too, the breadcrumb leads back, and an address that matches nothing gets a 404 page inside the app. On a phone the sidebar becomes a drawer: try the Phone width. Use the address bar above the preview: go Back, or type `/reports` and press Enter.",
    uses: [
      { label: "Router", href: "/docs/learn/pages" },
      { label: "location()", href: "/docs/learn/pages" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Accessibility", href: "/docs/learn/accessibility" },
      { label: "Table", href: "/components/table" },
      { label: "Drawer", href: "/components/drawer" },
      { label: "Icon", href: "/components/icon" },
      { label: "Badge", href: "/components/badge" },
      { label: "Avatar", href: "/components/avatar" },
      { label: "Progress", href: "/components/progress" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "One table of pages",
        from: "Router(",
        to: "not_found=NotFound,",
        text: "Each path maps to the component that draws it, written by name: the router builds a page when its path is visited and removes it when you leave. `<id>` matches any one part of the path and becomes the page's `id` prop. `not_found=` is the page for every address the table doesn't have.",
      },
      {
        title: "Links are plain links",
        from: "def SideLink(label: str, to: str, icon: str = \"\", on_go=None):",
        to: "+ (\"bg-zinc-200/70 text-zinc-950\" if current",
        text: "A sidebar item is an ordinary `a` with an `href`. Once the app has a Router, a click on a link to one of its pages changes the page in place, and Ctrl-click, middle-click and Copy link address still do what they always do. `location()` gives the path as a live value, so every link re-marks itself when it changes: `aria-current=\"page\"` on the page you are on, `\"true\"` on the section it sits in.",
      },
      {
        title: "Under a menu item, not only on it",
        from: "def is_here(path: str, to: str) -> bool:",
        to: "return path == to",
        text: "`/projects/apollo` belongs under **Projects**, so a link is marked when the path is its own or starts with it and a slash. `/` is the exception: every path starts with it.",
      },
      {
        title: "One page for every project",
        from: "def Project(id: str):",
        to: "return ProjectDetail(project) if project else NotFound()",
        text: "The path gives `id`; the page looks it up. An id that isn't a project shows the 404 page, inside **Projects**. Going from one project to another keeps this page and only changes `id`, so only what reads it is written again.",
      },
      {
        title: "A 404 page that helps",
        from: "def NotFound():",
        to: "children=[Icon(\"home\"), span(\"Go to the overview\")],",
        text: "It says which address it couldn't find, suggests why, and links home. It shows inside the app, so the sidebar beside it still works, and no item is marked.",
      },
      {
        title: "The sidebar becomes a drawer",
        from: "Drawer(",
        to: "if drawer",
        text: "On a phone the sidebar is hidden (`hidden md:flex`) and the button in the header opens the same `SideNav` in a `Drawer`. Its `on_go` closes the drawer when a link is followed, as the link changes the page. The drawer keeps the focus inside while open, and gives it back to the button when it closes.",
      },
      {
        title: "A breadcrumb from the path",
        from: "def trail(path: str) -> list:",
        to: "return [(section[0], path)] if section else [(\"Page not found\", path)]",
        text: "Worked out from the path, like the marks in the sidebar: a project's page gets **Projects › Beacon**, with Projects a link back. The last step is the page you are on, marked `aria-current=\"page\"` and not a link.",
      },
      {
        title: "Saying where you went",
        from: "# Read out when the page changes",
        to: "p(f\"{steps[-1][0]} page\"",
        text: "A click on a sidebar link leaves the focus on the link, and the page beside it changes in silence. This line, hidden from view, is read out by screen readers when it changes: the last step of the breadcrumb.",
      },
    ],
    variations: [
      {
        title: "Change page from code",
        text: "After an action, such as saving, `navigate` does what a click on a link does. Use a link when it is a link, something a person might open in a new tab; use `navigate` when it follows an action.",
        code: `from spidder import navigate

Button("Open the newest", on_click=lambda: navigate(f"/projects/{PROJECTS[0]['id']}"))`,
      },
      {
        title: "A page that loads its own data",
        text: "Put the id in a `fetch` URL. Moving from one project to the next keeps the page and changes `id`, so it loads the next one by itself.",
        code: `@component
def Project(id: str):
    project, loading, error = fetch(f"/api/projects/{id}")
    return (
        p("Loading…") if project is None and loading
        else NotFound() if project is None
        else ProjectDetail(project)
    )`,
      },
      {
        title: "A menu across the top",
        text: "For an app with a few pages, the same links in a header instead of a sidebar. `SideLink` works as it is; only the layout around it changes.",
        code: `div(className="min-h-dvh", children=[
    header(className="flex items-center gap-6 border-b border-zinc-200 px-4 h-14", children=[
        Workspace(),
        nav(aria_label="Main", children=[
            ul(className="flex gap-1",
               children=[li(SideLink(label, to, icon), key=to) for label, icon, to in MENU]),
        ]),
    ]),
    main(className="px-4 py-6", children=[Router({...}, not_found=NotFound)]),
])`,
      },
    ],
    pitfalls: [
      {
        title: "Calling the page in the table",
        text: "`Overview()` would build the page once, as the table is made, for every path. Write the name: the router builds each page when its path is visited, and gives it the path's params.",
        mistake: "page_called",
        fix: `Router({"/": Overview, "/team": Team})`,
      },
      {
        title: "A param the page doesn't take",
        text: "`<slug>` in the path becomes a `slug` prop, so the page has to take one. The compiler checks every path against its page.",
        mistake: "param_name",
        fix: `Router({"/projects": Projects, "/projects/<id>": Project})`,
      },
      {
        title: "A button where a link belongs",
        text: "A menu of buttons that call `navigate` looks the same, but can't be opened in a new tab, bookmarked or copied, and screen readers call it a button. If it goes to a page, make it an `a` with an `href`.",
      },
      {
        title: "Reloading on any page but the first",
        text: "On a static host, `/projects/apollo` isn't a file, so a reload or a shared link gets the host's own 404. `spidder build --host netlify` (or `vercel`, `cloudflare`, `github`, `surge`) writes what that host needs to serve the app for every path.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "The workspace, the sidebar links, the header, then the page" },
      { keys: ["Enter"], action: "Follow the focused link, or open the drawer from its button" },
      { keys: ["Esc"], action: "Close the drawer" },
    ],
    related: ["load-pages-on-visit", "list-detail", "login-gate"],
  },
};
