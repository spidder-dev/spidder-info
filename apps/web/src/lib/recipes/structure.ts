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
        to: "+ (\"bg-zinc-200/70 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50\" if current else \"text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 hover:text-zinc-950 dark:hover:text-zinc-50\"),",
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
        to: "className=\"flex flex-col items-start py-10\",",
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
        code: `div(
    header(
        Workspace(),
        nav(
            ul(
                [li(SideLink(label, to, icon), key=to) for label, icon, to in MENU],
                className="flex gap-1",
            ),
            aria_label="Main",
        ),
        className="flex items-center gap-6 border-b border-zinc-200 px-4 h-14",
    ),
    main(Router({...}, not_found=NotFound), className="px-4 py-6"),
    className="min-h-dvh",
)`,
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
  "login-gate": {
    exportName: "App",
    router: true,
    intro:
      "An invoicing app with public pages and private ones. Click **Invoices** while signed out: you are sent to sign in, and the address bar above the preview shows `/login?next=%2Finvoices`, the page you wanted. Sign in with `ada@ledger.app` and `ledger` (**Use demo account** fills them in) and you land on that page, not on a default one, and Back doesn't bounce you to the sign-in form. Open an invoice, sign out, then press Back: the private page asks you to sign in again. Type `/settings?tab=email` in the address bar while signed out, and the query comes back with you too. The account lives in the browser here, so the demo runs on its own; a real app asks its server, as the variations show.",
    uses: [
      { label: "Router", href: "/docs/learn/pages" },
      { label: "location()", href: "/docs/learn/pages#location" },
      { label: "navigate(replace=True)", href: "/docs/learn/pages#history" },
      { label: "Shared state", href: "/docs/learn/shared-state" },
      { label: "on_mount", href: "/docs/learn/lifetime" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Alert", href: "/components/alert" },
      { label: "Badge", href: "/components/badge" },
      { label: "Avatar", href: "/components/avatar" },
    ],
    frameHeight: 560,
    keyLines: [
      {
        title: "Who is signed in, for the whole app",
        from: "account, set_account = state(None)",
        to: "account, set_account = state(None)",
        before: 2,
        text: "State made at the top of the file belongs to the app, not to a page. The header, every private page and the sign-in form all read the same `account`, and all of them change when it is set.",
      },
      {
        title: "Every private page starts the same way",
        from: "def Invoices():",
        to: "return InvoiceList() if account else SignInFirst()",
        text: "The page itself if someone is signed in, the way to sign in if not. It reads `account`, so the moment you sign out, a private page on screen turns into `SignInFirst` by itself.",
      },
      {
        title: "Sent to sign in, with the way back",
        from: "def SignInFirst():",
        to: "return p(\"Taking you to sign in…\"",
        text: "It keeps the address you asked for, query and all, in the sign-in link's `next`. `urlencode` escapes it, so `/settings?tab=email` survives inside another address. `replace=True` takes the private address out of the history, so Back from the sign-in page doesn't bounce you straight back to it. A component's body can't change pages, so the redirect goes in `on_mount`.",
      },
      {
        title: "Only back to this site",
        from: "def safe_next(target: str) -> str:",
        to: "return \"/invoices\"",
        text: "`next` comes from the address, and anyone can send you a link. Without this check, `/login?next=//evil.example` would sign you in and hand you to someone else's site, trusting it. Only a path on this site counts, and never the sign-in page itself.",
      },
      {
        title: "Sign in, then go where you were going",
        from: "def sign_in():",
        to: "set_wrong(True)",
        text: "Setting `account` opens the private pages; `navigate(..., replace=True)` goes to the one you asked for, in place of the sign-in page in the history. A wrong password shows an `Alert`, which screen readers announce.",
      },
      {
        title: "Sign out: leave first",
        from: "def sign_out():",
        to: "set_account(None)",
        text: "Go home, and forget the account. Every private page reads `account`, so one still showing would turn into `SignInFirst` and head for the sign-in form; leaving it first means none is showing.",
      },
    ],
    variations: [
      {
        title: "Sign in with the server",
        text: "Send the email and password to your server, and set `account` from its answer. The server keeps the session in a cookie; the Login form recipe shows that side.",
        code: `def signed_in(answer):
    set_account(answer)
    navigate(safe_next(asked), replace=True)

send, signing_in, error = post("/api/login", then=lambda answer: signed_in(answer))

form(
    TextField(email, on_input=set_email, label="Email"),
    TextField(password, on_input=set_password, label="Password", type="password"),
    p(error, role="alert") if error else None,
    Button("Signing in…" if signing_in else "Sign in", type="submit", disabled=signing_in),
    on_submit=lambda: send({"email": email.strip(), "password": password}),
)`,
      },
      {
        title: "Pages for some people only",
        text: "A second check inside the first: signed in, but not allowed. Say so, rather than sending them to sign in again.",
        code: `@component
def NoAccess():
    return p("Only the account's owner can manage the team.", role="alert")

@component
def Team():
    return (TeamList() if account["role"] == "owner" else NoAccess()) if account else SignInFirst()`,
      },
      {
        title: "Skip the form when already signed in",
        text: "A signed-in person who follows a sign-in link goes straight on.",
        code: `# In Login, before the return:
on_mount(lambda: navigate(safe_next(asked), replace=True) if account else None)`,
      },
    ],
    pitfalls: [
      {
        title: "Passing the account to a page",
        text: "The router gives a page only its path's params, so a page can't take `signed_in` or `account` as a prop. Read the shared state in the page instead.",
        mistake: "page_prop",
        fix: `account, set_account = state(None)

@component
def Invoices():
    return InvoiceList() if account else SignInFirst()`,
      },
      {
        title: "Redirecting from the body",
        text: "A component's body works out what to show, and runs again whenever what it reads changes, so it can't change the page. Show a component that redirects as it mounts.",
        mistake: "redirect_in_body",
        fix: `@component
def SignInFirst():
    path, query = location()
    here = path + ("?" + urlencode(query) if query else "")
    on_mount(lambda: navigate("/login?" + urlencode({"next": here}), replace=True))
    return p("Taking you to sign in…", role="status")`,
      },
      {
        title: "Trusting the gate",
        text: "This hides pages; it doesn't protect data. Everything in the app is downloaded to anyone who opens it, so keep private data on the server, and have the server check the session on every request.",
      },
      {
        title: "Following any next=",
        text: "Check it is a path on your own site before you go there: `//evil.example` starts with a slash too.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "The logo, the menu, Sign in or Sign out, then the page" },
      { keys: ["Enter"], action: "Follow a link, or sign in from either field" },
    ],
    related: ["login-form", "pages-with-menu", "session-timeout"],
  },
  "shared-cart": {
    exportName: "App",
    router: true,
    intro:
      "A stationery shop with three pages: the catalogue, a page for each product, and the cart. Click **Add** on a card and the count in the header goes up at once, and a toast says what went in; open a product, pick a quantity and add it; open the cart and change a line. Go from page to page, or use Back, and the cart is still there, because it belongs to the app, not to the page that shows it. A reload empties it, as it would any state.",
    uses: [
      { label: "Shared state", href: "/docs/learn/shared-state" },
      { label: "Router", href: "/docs/learn/pages" },
      { label: "Same page, new params", href: "/docs/learn/pages#same-page" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Button", href: "/components/button" },
      { label: "Icon", href: "/components/icon" },
      { label: "Toast", href: "/components/toast" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "One cart, made at the top of the file",
        from: "cart, set_cart = state([])",
        to: "cart, set_cart = state([])",
        before: 2,
        text: "No store, no provider. State at the top of a file is shared by every component that reads it, and lives as long as the app: the header and the pages see the same `cart`.",
      },
      {
        title: "A new list each time",
        from: "def added(lines: list, id: str, qty: int) -> list:",
        to: "return lines + [{\"id\": id, \"qty\": qty}]",
        text: "Every change makes a new list, and `set_cart` hands it to everything that shows the cart. It is a plain function: the components pass `cart` in, since only a component reads shared state.",
      },
      {
        title: "Add from any page",
        from: "def Card(product: dict):",
        to: "className=\"flex flex-col\",",
        text: "A card in the catalogue sets the cart directly. Nothing is passed down through the pages and nothing is passed back up: any component can read `cart` and call `set_cart`. It also notes what it added, for the toast.",
      },
      {
        title: "A toast for every add from the catalogue",
        from: "# Outside the Router too",
        to: "for note in ([added_note] if added_note[\"name\"] else [])",
        text: "A count in the header is easy to miss, so an add from a card also says so, where people look: \"Added to cart. Brass pen. 1 in your cart.\" The note is shared state like the cart, and the toast sits beside the Router, so it stays while you go to the cart. Each add counts up `n`, and the toast is keyed by it: a quick second add replaces the toast and starts its four seconds again, rather than leaving the old one to close early. It closes itself, waits while the pointer is on it, and is a `role=\"status\"`, so screen readers read it out. A product's own page says it in a line under its button instead, beside the quantity you picked.",
      },
      {
        title: "The count in the header",
        from: "def CartLink():",
        to: "className=\"relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-200 dark:ring-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50\",",
        text: "The header sits outside the Router, beside every page. It reads `cart`, so it updates whichever page did the adding. The visible number is hidden from screen readers; the link's name says it in words: \"Cart, 3 items\".",
      },
      {
        title: "State that knows which product it is for",
        from: "def ProductDetail(product: dict):",
        to: "set_choice({\"id\": product[\"id\"], \"qty\": 1, \"added\": True})",
        text: "Going from one product to another keeps the page and changes its `id`, and the page's state with it. So the quantity and the \"Added\" note carry the id they are for, and another product starts fresh.",
      },
      {
        title: "Saying it was added",
        from: "# Always on the page, so screen readers hear what appears in it.",
        to: "className=\"mt-3 flex min-h-5 items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-400\",",
        text: "The status line is always on the page and fills when you add, so screen readers announce \"Added. 3 in your cart.\" without the focus moving.",
      },
    ],
    variations: [
      {
        title: "The cart in a file of its own",
        text: "Shared state can live in any module. Pages in other files import the same `cart`, which is what you want once pages get files of their own.",
        code: `# store.py
from spidder import state

cart, set_cart = state([])

# app.py, and any page in a file of its own
from store import cart, set_cart`,
      },
      {
        title: "A free-shipping note",
        text: "Anything worked out from the cart updates with it, wherever it is shown.",
        code: `@component
def FreeShipping():
    left = 50 - subtotal(cart)
    return p(
        f"Add {money(left)} more for free shipping." if left > 0 else "Your order ships free.",
        role="status",
    )`,
      },
      {
        title: "Save the cart on the server",
        text: "Change the cart at once, then save it. If saving fails, the cart stays as it is on the page, and the next add sends it all again.",
        code: `save, saving, save_error = post("/api/cart")

def add():
    lines = added(cart, id, 1)
    set_cart(lines)
    save({"lines": lines})`,
      },
    ],
    pitfalls: [
      {
        title: "Reading the cart in a helper",
        text: "A plain function has no wires of its own, so a helper that read `cart` would never update what shows it. Pass the cart in from the component: `count(cart)`.",
        mistake: "cart_in_helper",
        fix: `def count(lines: list) -> int:
    return sum(line["qty"] for line in lines)

items = count(cart)  # in the component`,
      },
      {
        title: "Changing the cart in place",
        text: "`cart.append(...)` changes the list without telling anything. Make a new list and set it.",
        mistake: "append_to_cart",
        fix: `set_cart(cart + [{"id": product["id"], "qty": 1}])`,
      },
      {
        title: "A cart in each page",
        text: "`state([])` inside a component gives that component its own cart, which is gone when its page is left. Shared state goes at the top of a file.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "The shop's name, Shop, the cart link, then each product and its Add button" },
      { keys: ["Enter", "Space"], action: "Add, change a quantity or remove a line" },
    ],
    related: ["cart-totals", "pages-with-menu", "list-detail"],
  },
  "page-titles": {
    exportName: "App",
    router: true,
    intro:
      "A mail app whose every page names the browser tab, so a tab, a bookmark and the history say where they lead: \"(2) Inbox · Relay\" while two messages are unread, then the subject of the message you open. Open a message and go back: the count in the menu, and in the title, goes down. When the page changes, the keyboard focus moves to its heading, so a screen reader announces the new page instead of nothing. Use the Tab key after a click to see where the focus went. The preview is in a frame, which has no tab of its own: **Open in a new tab** to see the titles.",
    uses: [
      { label: "page_title", href: "/docs/pages#title" },
      { label: "focus and unique_id", href: "/docs/learn/accessibility" },
      { label: "on_mount", href: "/docs/learn/lifetime" },
      { label: "Shared state", href: "/docs/learn/shared-state" },
      { label: "Router", href: "/docs/learn/pages" },
      { label: "Avatar", href: "/components/avatar" },
      { label: "Icon", href: "/components/icon" },
    ],
    frameHeight: 560,
    keyLines: [
      {
        title: "One way to write a title",
        from: "def tab(name: str, count: int = 0) -> str:",
        to: "return f\"({count}) {name} · Relay\" if count else",
        text: "The page first, the app last: a narrow tab shows only its start, and that should be what tells two tabs apart. A count goes in front, where it is seen.",
      },
      {
        title: "A page names its tab",
        from: "def Inbox():",
        to: "page_title(tab(\"Inbox\", len(unread)))",
        text: "`page_title` goes on a line of its own in the body. It reads `unread`, so the title changes whenever the count does, on any page that changes it. When the page leaves, the next page's title takes over.",
      },
      {
        title: "A message names it with its subject",
        from: "def Reading(message: dict):",
        to: "on_mount(lambda: set_unread(unread - {message[\"id\"]}))",
        text: "The subject is what a person looks for in a row of tabs. Opening a message marks it read as it mounts, so the inbox count, the menu and the titles all go down by one.",
      },
      {
        title: "Focus to the heading",
        from: "def Heading(text: str, sub: str = \"\"):",
        to: "className=\"mb-5\",",
        text: "Every page draws its heading with this one component. As it mounts, it moves the focus to the `h1`, and a screen reader reads it out: the new page is announced, and Tab goes on from the top of it. `tabindex=\"-1\"` lets the heading take the focus from code without adding a stop to the Tab order; `unique_id` gives it an id no other component has.",
      },
      {
        title: "But not on the first page",
        from: "first, set_first = state(True)",
        to: "first, set_first = state(True)",
        before: 2,
        text: "When the app opens, the browser already starts at the top, and a screen reader reads the page from there; moving the focus would skip the menu. So the first heading only notes that the app has opened, and every heading after it takes the focus.",
      },
      {
        title: "A row with one clear name",
        from: "# One clear name for the whole row",
        to: "aria_label=f\"{message['from']}: {message['subject']}\"",
        text: "The link holds initials, a name, a time and a subject. Read together they run into one another, so the link gets a name of its own, with \"unread\" where it is.",
      },
    ],
    variations: [
      {
        title: "A title from the address",
        text: "A search page named by what was searched, so two searches in two tabs can be told apart.",
        code: `@component
def Search():
    _, query = location()
    q = query.get("q", "")
    page_title(tab(f"“{q}”") if q else tab("Search"))
    return h1(f"Results for {q}" if q else "Search")`,
      },
      {
        title: "A title for pages that have none",
        text: "A title in the layout names the tab whenever the page shown doesn't. The newest title on the page wins, so a page's own title still comes first.",
        code: `@component
def App():
    page_title("Relay")
    return div(Menu(), Router({...}))`,
      },
      {
        title: "Announce without moving the focus",
        text: "Where the focus should stay put, such as a menu you click through, a polite live region says the new page's name instead. Pages with a menu does it this way.",
        code: `p(f"{name} page", aria_live="polite", className="sr-only")`,
      },
    ],
    pitfalls: [
      {
        title: "Setting the title from a handler",
        text: "`page_title` belongs to the component's body, where it follows what it reads. To change the title from a click, set the state it reads.",
        mistake: "title_in_handler",
        fix: `page_title(tab("Inbox", len(unread)))

Button("Mark all read", on_click=lambda: set_unread(set()))`,
      },
      {
        title: "Focus in the body",
        text: "`focus(id)` moves the focus, so it can't run every time the body is worked out. Put it in `on_mount`, or in a handler.",
        fix: `on_mount(lambda: focus(heading))`,
      },
      {
        title: "Same page, new params",
        text: "Going from `/messages/m6` straight to `/messages/m5` keeps the page and changes its `id`, so the heading doesn't mount again and the focus doesn't move. Where pages link to each other like that, move the focus in the handler that changes the message, or announce the change with a live region.",
      },
      {
        title: "A heading the Tab key reaches",
        text: "`tabindex=\"0\"` would add the heading to the Tab order, where it does nothing. `-1` lets code focus it and Tab pass it by.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "The mailboxes, then the messages; after a change of page, on from its heading" },
      { keys: ["Enter"], action: "Open a message or a mailbox" },
      { keys: ["Space"], action: "Star or unstar the open message" },
    ],
    related: ["pages-with-menu", "when-something-breaks", "search-in-url"],
  },
  "load-pages-on-visit": {
    exportName: "App",
    router: true,
    intro:
      "An analytics app with four pages: an overview, a chart, a sortable table of invoices and two settings. `spidder build --split` gives each page a file of its own, fetched the first time it shows, so the first visit downloads the app and the page it opens on, and Billing's table comes only when someone opens Billing. Split, this app's first visit is 17.9 KB gzipped, the main file and the overview's, against nearly 22 KB in one piece. The cookbook builds every recipe in one file, so the preview and the code below are the whole app in one piece; **Split it into files** shows the layout that splits, and what the build writes.",
    uses: [
      { label: "spidder build --split", href: "/docs/pages#split" },
      { label: "Router", href: "/docs/learn/pages" },
      { label: "Imports", href: "/docs/imports" },
      { label: "statistics", href: "/docs/stdlib" },
      { label: "Table", href: "/components/table" },
      { label: "Switch", href: "/components/switch" },
      { label: "Badge", href: "/components/badge" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "Pages written by name",
        from: "# Pages written by name",
        to: "Router({\"/\": Overview",
        text: "The router builds a page when its path is visited, so it needs its code only then. Split, each page imported from a file of its own is fetched the first time its path is visited, and kept after that: going back to it is instant.",
      },
      {
        title: "Outside the Router, in the main file",
        from: "# What is outside the Router",
        to: "MENU = [",
        text: "The header and its links show on every page, so they are in the main file, with the runtime. So is anything more than one page uses, such as `Title` and `Tile`.",
      },
      {
        title: "The heaviest page",
        from: "def Billing():",
        to: "label=\"Invoices\",",
        text: "`Table` brings sorting with it: Billing's file is 4.2 KB gzipped, five times the overview's. Split, nobody who never opens Billing downloads it.",
      },
      {
        title: "A chart worked out on the page",
        from: "def Bars(values: list, labels: list):",
        to: "aria_label=\"Revenue by month: \" + \", \".join(f\"{labels[i]} {thousands(values[i])}\" for i in range(len(values))),",
        text: "An SVG bar chart from the numbers, scaled to the largest. Screen readers get the numbers themselves, in the chart's name. Only Reports uses it, so split, it goes in Reports' file.",
      },
      {
        title: "A page's state lasts while it shows",
        from: "def Settings():",
        to: "className=\"max-w-xl\",",
        text: "Its code is kept once loaded, but the page itself is built again on each visit: leave Settings and come back, and the switches are as they started. State that must outlast the page goes at the top of a file.",
      },
    ],
    variations: [
      {
        title: "Split it into files",
        text: "Each page in a module of its own, imported by name; what more than one page uses in another. Then `split = true` (or `spidder build --split`). This is what the build writes for this app.",
        code: `# orbit/
#   pyproject.toml
#   app.py           App, MenuLink, NotFound and the Router
#   parts.py         Title, Tile and the numbers, used by more than one page
#   pages/overview.py, reports.py, billing.py, settings.py

# pyproject.toml
[tool.spidder]
split = true

# app.py
from pages.overview import Overview
from pages.reports import Reports
from pages.billing import Billing
from pages.settings import Settings

Router({"/": Overview, "/reports": Reports, "/billing": Billing, "/settings": Settings}, not_found=NotFound)

# $ spidder build
#   app.js (56.6 KB, 17.1 KB gzipped)
#   _pages/Overview.js (2.0 KB, 0.8 KB gzipped)
#   _pages/Reports.js (4.4 KB, 1.4 KB gzipped)
#   _pages/Billing.js (17.0 KB, 4.2 KB gzipped)
#   _pages/Settings.js (4.9 KB, 1.6 KB gzipped)`,
      },
      {
        title: "A page in a file of its own",
        text: "It imports what it uses, like any module. Shared parts come from their own file, and end up in the main one.",
        code: `# pages/billing.py
from spidder import component, div
from spidder.ui import Table
from parts import INVOICES, Title

COLUMNS = [
    {"key": "number", "label": "Invoice"},
    {"key": "amount", "label": "Amount", "align": "right"},
    {"key": "status", "label": "Status", "badge": {"Due": "amber", "Paid": "green"}},
]

@component
def Billing():
    return div(
        Title("Billing", "Business plan · renews on January 1."),
        Table(COLUMNS, INVOICES, label="Invoices"),
    )`,
      },
      {
        title: "Its data when it shows, too",
        text: "A page that fetches its data loads it on the first visit, with its code, and nobody else asks for it.",
        code: `@component
def Billing():
    invoices, loading, error, reload = fetch("/api/invoices")
    return div(
        h1("Billing"),
        p(error, role="alert") if error
        else Skeleton(className="h-40") if invoices is None
        else Table(COLUMNS, invoices, label="Invoices"),
    )`,
      },
    ],
    pitfalls: [
      {
        title: "Calling the page in the table",
        text: "`Overview()` builds the page once, as the table is made, instead of when its path is visited. Write the name.",
        mistake: "page_called",
        fix: `Router({"/": Overview, "/billing": Billing})`,
      },
      {
        title: "A lambda to put it off",
        text: "The router already waits until a page is visited, and `--split` already waits to load its code. A page is a component, named, never a function that makes one.",
        mistake: "page_lambda",
        fix: `Router({"/": Overview, "/billing": Billing})`,
      },
      {
        title: "Pages beside App don't split",
        text: "Every component in the file you build is part of the main file, so a page defined there stays in it. Built with `--split`, this recipe's one file says \"no page a Router shows can have a file of its own, so there is one bundle\". Move pages to modules of their own. A page also shown outside the Router stays in the main file too.",
      },
      {
        title: "The first visit waits",
        text: "The first time a page shows, nothing is there until its file arrives; later visits are instant. If the file can't load, the Router's `error=` page shows, and going to the page again tries again, so give the Router an error page.",
      },
      {
        title: "Splitting a small app",
        text: "The runtime is in the main file either way. For a few small pages, splitting saves little: it pays off as pages grow, or when one page is much heavier than the rest.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "The logo, the menu, then the page" },
      { keys: ["Enter"], action: "Follow a link, or sort the table by the focused column" },
      { keys: ["Space"], action: "Turn the focused switch on or off" },
    ],
    related: ["pages-with-menu", "when-something-breaks", "server-table"],
  },
  "when-something-breaks": {
    exportName: "App",
    router: true,
    intro:
      "An order desk where a page that fails shows a friendly error page in its place, inside the app, instead of a blank screen. Order **#1047** came in damaged, its lamp has no price, and adding up its total raises `KeyError`: open it. The header still works, **Back to orders** recovers, and **Technical details** says what happened. Type `abc` in **Go to order**: `int(\"abc\")` raises `ValueError`, another error. Type `9999`: no such order, so that is the \"Nothing here\" page, not an error.",
    uses: [
      { label: "Router error=", href: "/docs/learn/pages#errors" },
      { label: "not_found=", href: "/docs/learn/pages" },
      { label: "Errors, in the reference", href: "/docs/pages#errors" },
      { label: "Testing", href: "/docs/learn/testing" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Badge", href: "/components/badge" },
      { label: "Icon", href: "/components/icon" },
    ],
    frameHeight: 560,
    keyLines: [
      {
        title: "One more page for the router",
        from: "# error= is the page for a page that raised",
        to: "Router({\"/\": Orders, \"/orders/<number>\": Order}, not_found=NotFound, error=Broken)",
        text: "`not_found=` is for an address no path matches. `error=` is for a page that matched and then raised: the router takes it away, whole, and shows this one in its place. The next change of address builds its page afresh, so the app recovers by itself.",
      },
      {
        title: "The error page",
        from: "def Broken(message: str):",
        to: "className=\"mx-auto flex max-w-lg flex-col items-center py-14 text-center\",",
        text: "It gets one prop, `message`: the error's type and text, as Python would print them, \"KeyError: 'price'\". `role=\"alert\"` has screen readers announce it. It says what happened in plain words, that the rest still works, and where to go next.",
      },
      {
        title: "Details for whoever fixes it",
        from: "a(\"Report it\", href=f\"mailto:",
        to: "className=\"mt-6 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-left\",",
        text: "The technical part is folded away under a `details`, out of the way but there to copy. **Report it** opens an email with the address and the error already in it; `quote` escapes them for a link.",
      },
      {
        title: "A page that fails",
        from: "def OrderDetail(order: dict):",
        to: "amount = total(order)",
        text: "Nothing here expects an error: `total` adds up prices, and one is missing. In the browser as in Python, `item[\"price\"]` raises `KeyError`, and that is caught by the router, not by the page.",
      },
      {
        title: "A bad address raises too",
        from: "def Order(number: str):",
        to: "return OrderDetail(order) if order else NotFound()",
        text: "`int(\"abc\")` raises `ValueError`, so a mistyped address is an error. A number with no order is not: `find` gives `None`, and the page shows `NotFound` itself.",
      },
    ],
    variations: [
      {
        title: "Say what a bad address means",
        text: "Where you know what an input means, say it in the page, and keep the error page for what you didn't expect.",
        code: `@component
def Order(number: str):
    order = find(int(number)) if number.isdigit() else None
    return OrderDetail(order) if order else NotFound()`,
      },
      {
        title: "Tell your server",
        text: "Send each error as the error page shows it, so you hear about it before anyone writes in.",
        code: `@component
def Broken(message: str):
    path, _ = location()
    report, sending, failed = post("/api/errors")
    on_mount(lambda: report({"path": path, "message": message}))
    ...`,
      },
      {
        title: "Words for each kind of error",
        text: "`message` starts with the error's type, so the page can say something closer to what happened.",
        code: `reason = (
    "Part of this record is missing." if message.startswith("KeyError")
    else "That address isn't a valid order number." if message.startswith("ValueError")
    else "Something went wrong while showing it."
)`,
      },
    ],
    pitfalls: [
      {
        title: "Naming the prop anything but message",
        text: "The router gives the error page one prop, `message`, and the compiler checks the page takes it. Call the parameter `message`.",
        mistake: "error_prop",
        fix: `@component
def Broken(message: str):
    ...`,
      },
      {
        title: "Expecting it to catch every error",
        text: "It catches what goes wrong while a page is built, or later while it updates. An error in a click handler leaves the page as it was, and is reported in the browser's console; check for those where they can happen.",
      },
      {
        title: "Showing the error to everyone",
        text: "The message is for whoever fixes it. Keep it folded away, and never put secrets in an error's text.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "The app's name, Go to order, Open, then each order" },
      { keys: ["Enter"], action: "Open the order typed, or the focused one" },
      { keys: ["Enter", "Space"], action: "Open or close Technical details" },
    ],
    related: ["pages-with-menu", "list-detail", "page-titles"],
  },
};
