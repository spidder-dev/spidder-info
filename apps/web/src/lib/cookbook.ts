/**
 * The cookbook: small, complete apps for the screens every app needs. Each ready recipe is a folder in
 * spidder/cookbook/<id>/ (app.py, its tests, and mistakes/ that are meant to fail), which
 * scripts/compile-demos.sh builds, tests and photographs into public/live/cookbook/<id>/.
 *
 * Text fields take **bold**, `code` and [links](/path), as the changelog's do.
 */

export const categories = [
  { id: "forms", title: "Forms and input", blurb: "Fields, checks and the moment a user presses submit." },
  { id: "server", title: "Data from a server", blurb: "Loading, saving and what to show while you wait." },
  { id: "structure", title: "App structure", blurb: "Pages, layouts and state more than one page shares." },
  { id: "ui", title: "Everyday UI", blurb: "Dialogs, tabs, timers and the other pieces apps are made of." },
  { id: "browser", title: "Browser and JavaScript", blurb: "Storage, the clipboard and JavaScript libraries, through @js." },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

export type Level = "Beginner" | "Intermediate" | "Advanced";

/**
 * A stretch of app.py worth reading on its own: from the first line containing `from` to the first after it containing
 * `to`, starting `before` lines earlier when the line that is easy to find isn't the one to start on.
 */
export type KeyLines = { title: string; from: string; to: string; text: string; before?: number };

export type Recipe = {
  id: string;
  /** Its place in the cookbook, 1 to 30. */
  number: number;
  title: string;
  /** One line, for cards and search results. */
  summary: string;
  category: CategoryId;
  level: Level;
  /** Written up, built and tested. Without it, the recipe is listed as coming soon. */
  ready?: {
    /** The component app.py exports, which `spidder build` mounts. */
    exportName: string;
    /** What the recipe shows, for the top of its page. */
    intro: string;
    /** The features it uses, each linking to where the docs explain it. */
    uses: { label: string; href: string }[];
    /** How tall the preview frame is on a desktop, in pixels: tall enough for the app's tallest state. */
    frameHeight: number;
    /**
     * The recipe talks to a server: its folder has server.py, a FastAPI server to run it with, and standin.js,
     * which answers the same requests in the live preview.
     */
    server?: boolean;
    /**
     * The recipe has a Router. compile-demos.sh builds it with --base and a frame.html that tells the page each
     * change of address, so the preview has an address bar with Back and Forward.
     */
    router?: boolean;
    keyLines: KeyLines[];
    variations: { title: string; text: string; code: string }[];
    /** Mistakes worth knowing. `mistake` names a file in mistakes/ whose real error the page shows. */
    pitfalls: { title: string; text: string; mistake?: string; fix?: string }[];
    keyboard: { keys: string[]; action: string }[];
    /** Recipes to read next, by id. */
    related: string[];
  };
};

export const recipes: Recipe[] = [
  {
    id: "signup-form",
    number: 1,
    title: "Signup form with validation",
    summary: "Errors under each field once you leave it, a password checklist, and a summary when you submit too early.",
    category: "forms",
    level: "Beginner",
    ready: {
      exportName: "SignupForm",
      intro:
        "A signup page, the form beside a panel on what you get, that checks as you go without nagging. Each field keeps quiet until you leave it, then says exactly what is wrong. The password shows its rules as a checklist that ticks off while you type. Press **Create account** too early and a summary tells you how many fields are left; fill everything in and you are welcomed by name.",
      uses: [
        { label: "state", href: "/docs/state" },
        { label: "Computed values", href: "/docs/computed" },
        { label: "Forms", href: "/docs/forms" },
        { label: "Events", href: "/docs/events" },
        { label: "TextField", href: "/components/text-field" },
        { label: "Checkbox", href: "/components/checkbox" },
        { label: "Alert", href: "/components/alert" },
        { label: "Avatar", href: "/components/avatar" },
      ],
      frameHeight: 760,
      keyLines: [
        {
          title: "Every check is a plain function",
          from: "def email_error",
          to: 'return ""',
          text: "A rule takes the value and returns the message to show, or an empty string when the value is fine. It knows nothing about the page, so you can read it, reuse it on a server, and test it on its own.",
        },
        {
          title: "One dict of errors, worked out from the state",
          from: "errors = {",
          to: "count = len(",
          text: "These lines run again whenever a value they read changes, so `errors` is always up to date as the user types. `visible` decides which of them to show, and `count` feeds the summary. There is no separate \"validate\" step to forget to call.",
        },
        {
          title: "Show an error only after the user leaves the field",
          from: "def visible",
          to: "return shown",
          text: "Nobody wants \"Enter your email address\" while they are still typing it. A field's error appears once the user has been in it and left (the `left` set), or once they press submit (`tried`). After that it updates live, so it disappears the moment the value is right.",
        },
        {
          title: "Handlers are plain functions",
          from: "def leave(field):",
          to: "set_done(False)",
          text: "A `def` in the component that calls a setter is an event handler. `leave` records that the user has been in a field and left it: `left | {field}` is a new set with the field added, given to the setter, since state is never changed in place. `submit` marks the form as tried and finishes it only when nothing is left to fix; `restart` empties everything for **Start over**.",
        },
        {
          title: "Leaving a field",
          from: "TextField(",
          to: 'on_blur=lambda: leave("email"),',
          text: "`on_blur` runs when focus leaves the box, which is the moment to start showing its error. `autocomplete` tells the browser what each field is, so it can fill in the name and email and offer to save a new password.",
        },
        {
          title: "Submit always works, and says what is left",
          from: "on_submit=submit,",
          to: "else None,",
          before: 1,
          text: "The button is never disabled: a disabled button can't tell anyone, least of all a screen reader user, why it won't work. Pressing it marks the form as tried, which shows every error, and the `Alert` (with `role=\"alert\"`, so it is read out) counts what is left. With nothing left, `done` turns true and the form becomes the welcome.",
        },
        {
          title: "One view or the other",
          from: "Welcome(name, email, on_restart=restart)",
          to: "else div(",
          text: "A component returns its view once, at the end, so the choice between two views goes in it, as a conditional expression: spidder swaps the welcome in for the form when `done` changes, and back again on **Start over**. The dark panel beside them stays put.",
        },
      ],
      variations: [
        {
          title: "Send it to your server",
          text: "Swap `set_done` for a `post`. The button shows a spinner while it sends, the welcome waits for the server, and a refusal (an email already in use, say) appears above the button. An incomplete form is never sent.",
          code: `# In SignupForm, under the other state:
create, creating, create_error = post("/api/signup", then=lambda account: set_done(True))

# submit sends instead of finishing at once:
def submit():
    set_tried(True)
    if count == 0:
        create({"name": name, "email": email, "password": password})

# And above the button:
Alert("Could not create your account", create_error, tone="error") if create_error else None,
Button("Create account", type="submit", loading=creating, className="mt-1 w-full"),`,
        },
        {
          title: "Ask for the password twice",
          text: "One more value, one more rule in the dict, one more field. The summary counts it with no other change, because it counts the dict.",
          code: `confirm, set_confirm = state("")

errors = {
    # ...the four above, then:
    "confirm": "" if confirm == password else "The passwords don't match.",
}

TextField(confirm, on_input=set_confirm, label="Confirm password", type="password",
          autocomplete="new-password", hint="Type it once more.", error=shown["confirm"],
          on_blur=lambda: leave("confirm")),`,
        },
        {
          title: "Disable the button until the form is complete",
          text: "If your design calls for it, it is one argument. Keep the errors visible as the user types, though: a grey button with no reason given is the most common way forms lose people.",
          code: `Button("Create account", type="submit", disabled=count > 0, className="mt-1 w-full"),`,
        },
      ],
      pitfalls: [
        {
          title: "Returning early from the component",
          text: "It is the first thing most people try for \"show the welcome when done\". An `if` in the body can work out values, but a component returns its view once, at the end, so that spidder can swap parts of it in place. The compiler stops you and says what to write instead.",
          mistake: "early_return",
          fix: `return (
    p("Welcome aboard!") if done
    else Button("Create account", on_click=lambda: set_done(True))
)`,
        },
        {
          title: "Adding to the set you already have",
          text: "`left.add(\"name\")` looks right, but it changes the set in place, and nothing on the page would hear about it. The compiler refuses it. Make a new set and give it to the setter.",
          mistake: "set_add",
          fix: `on_blur=lambda: set_left(left | {"name"})`,
        },
        {
          title: "An error line that pushes the button down",
          text: "If an error appears below a field when it loses focus, everything under it moves. Click **Create account** straight from a field and the button slides away between pressing the mouse and letting go, so the click is lost. Here every field has a hint that its error replaces, and the password's checklist turns red in place, so nothing below ever moves.",
        },
      ],
      keyboard: [
        { keys: ["Tab"], action: "Next field, then the checkbox and the button" },
        { keys: ["Shift", "Tab"], action: "Previous field" },
        { keys: ["Space"], action: "Tick or untick the terms" },
        { keys: ["Enter"], action: "Submit, from any field" },
      ],
      related: ["login-form", "wizard", "add-remove-rows"],
    },
  },
  {
    id: "login-form",
    number: 2,
    title: "Login form",
    summary: "A \"Signing in…\" state, the server's error, then on to the dashboard.",
    category: "forms",
    level: "Beginner",
    ready: {
      exportName: "Login",
      server: true,
      intro:
        "A sign-in card that talks to a real login route. The button says **Signing in…** while the server checks, a wrong password comes back as a plain sentence, and five wrong tries in a minute get a polite \"wait\". Once the server says yes, the dashboard takes the card's place, and **Sign out** brings it back with the password emptied. The server keeps the session in a cookie that scripts can't read. Try ada@example.com with the password analytical, then take the server down under the preview.",
      uses: [
        { label: "post", href: "/docs/sending" },
        { label: "Forms", href: "/docs/forms" },
        { label: "Conditionals", href: "/docs/conditionals" },
        { label: "focus()", href: "/docs/learn/accessibility" },
        { label: "TextField", href: "/components/text-field" },
        { label: "Checkbox", href: "/components/checkbox" },
        { label: "Alert", href: "/components/alert" },
        { label: "Avatar", href: "/components/avatar" },
      ],
      frameHeight: 660,
      keyLines: [
        {
          title: "One post, and a check before it goes",
          from: "send, signing_in, error = post(",
          to: "send({\"email\"",
          text: "`post` gives a function that sends, whether a request is out, and the error if one failed. `submit` marks the form as tried, which shows any field errors, and sends only when both fields are filled in, so the server never sees an empty form.",
        },
        {
          title: "The button says what is happening",
          from: "Alert(\"Couldn't sign you in\"",
          to: "Button(\"Signing in…\"",
          text: "While the request is out, the button reads **Signing in…** and shows a spinner, and pressing it again sends nothing more. The last try's error hides while the next try is out, so it doesn't sit there while the server checks again.",
        },
        {
          title: "A status, in words",
          from: "def problem(error: str) -> str:",
          to: "return f\"Couldn't reach the server",
          text: "A failed request's error starts with its status, such as `401 Unauthorized`, and goes on with what the server said, if it said something short. Turn the statuses you expect into sentences: 401 is a wrong email or password, 429 is too many tries. Anything else is the network or the server, and says so.",
        },
        {
          title: "Signed in, and signed out",
          from: "def signed_in(answer):",
          to: "focus(f\"{ids}-password\")",
          text: "The server's answer is the account, so it goes straight into state, and the password is emptied: it has done its job. `focus()` moves the keyboard to the dashboard's heading, so a screen reader announces it, and back to the password field on the way out.",
        },
        {
          title: "One view or the other",
          from: "Dashboard(account, heading=",
          to: "else div(",
          text: "`account` is `None` until the server says yes, so the view is the sign-in form or the dashboard by it. Each keeps its own state: the dashboard's sign-out request lives and goes with it.",
        },
      ],
      variations: [
        {
          title: "Keep me signed in",
          text: "Send one more field, and let the server make the cookie outlive the browser only when asked.",
          code: `remember, set_remember = state(False)

Checkbox(remember, on_change=set_remember, label="Keep me signed in"),
send({"email": email.strip(), "password": password, "remember": remember})

# server.py
response.set_cookie("session", token, httponly=True, samesite="lax",
                    max_age=30 * 24 * 3600 if credentials.remember else None)`,
        },
        {
          title: "Stay signed in across reloads",
          text: "Ask the server who is signed in as the page opens, and ask again after signing in or out. Have `/api/me` answer `{\"account\": None}` rather than 401, so the answer is always the server's latest.",
          code: `me, checking, me_error, recheck = fetch("/api/me")
account = me["account"] if me else None

send, signing_in, error = post("/api/login", then=lambda answer: recheck())

return (
    p("Loading…") if me is None
    else Dashboard(account, ...) if account
    else Card(...)
)`,
        },
        {
          title: "A token instead of a cookie",
          text: "For an API on another domain, have the login answer with a token and send it as a header. Keep it in state, in memory, rather than in local storage, where any script on the page could read it later.",
          code: `token, set_token = state("")

tasks, loading_tasks, tasks_error = fetch(
    "/api/tasks" if token else None,
    headers={"Authorization": f"Bearer {token}"},
)`,
        },
      ],
      pitfalls: [
        {
          title: "Calling send in on_submit",
          text: "`on_submit=send({...})` calls `send` while the form is being built, not when it is submitted. Give `on_submit` a function: a `def` such as `submit`, or a lambda.",
          mistake: "submit_called",
          fix: `def submit():
    send({"email": email, "password": password})

form(on_submit=submit, children=[...])`,
        },
        {
          title: "Sending the fields one by one",
          text: "`send` takes one argument, the body, which goes to the server as JSON. Put the fields in a dict.",
          mistake: "send_two_args",
          fix: `send({"email": email, "password": password})`,
        },
        {
          title: "Saying which part was wrong",
          text: "\"No account with that email\" tells anyone who asks which emails have accounts. The server here gives the same 401 for an unknown email and a wrong password, and the form says \"don't match\" for both.",
        },
        {
          title: "Keeping the session where scripts can read it",
          text: "A session in local storage is readable by every script on the page, including one slipped in by a bad dependency. The server here sets an httpOnly cookie, which the browser sends by itself and no script can read.",
        },
      ],
      keyboard: [
        { keys: ["Tab"], action: "Email, Password, Show password, then Sign in" },
        { keys: ["Space"], action: "Show or hide the password" },
        { keys: ["Enter"], action: "Sign in, from either field" },
      ],
      related: ["signup-form", "login-gate", "crud"],
    },
  },
  { id: "wizard", number: 3, title: "Multi-step form", summary: "Back and Next through three steps, input kept, and a review before submitting.", category: "forms", level: "Intermediate" },
  {
    id: "search-as-you-type",
    number: 4,
    title: "Search as you type",
    summary: "A list that filters while you type, with a count, a clear button and \"No results\".",
    category: "forms",
    level: "Beginner",
    ready: {
      exportName: "PeopleSearch",
      intro:
        "A team directory that narrows with every key. It matches names and roles, ignoring case, and marks the match in each row. A count under the list says how many are left, and screen readers hear it without leaving the box. When no one matches, the list says so and offers a way back. **Escape** or **Clear** empties the search and leaves the cursor in the box.",
      uses: [
        { label: "state", href: "/docs/state" },
        { label: "Computed values", href: "/docs/computed" },
        { label: "Lists and keys", href: "/docs/lists" },
        { label: "Events", href: "/docs/events" },
        { label: "focus()", href: "/docs/learn/accessibility" },
        { label: "Icon", href: "/components/icon" },
        { label: "Avatar", href: "/components/avatar" },
      ],
      frameHeight: 640,
      keyLines: [
        {
          title: "The list is worked out from the query",
          from: "wanted = query.strip()",
          to: "found = [",
          text: "There is no search step and no list in state: `found` is computed from `query`, so it is right after every key. `strip()` drops the spaces a paste brings along, which would otherwise match no one.",
        },
        {
          title: "A search box",
          from: "input(",
          to: "spellcheck=\"false\",",
          text: "`type=\"search\"` tells the browser and screen readers what the box is for. `on_input=set_query` hands each new value straight to the setter. `on_keydown` gives the key's name, so Escape can clear. Autocomplete and spellcheck are off: past searches and red underlines get in the way here.",
        },
        {
          title: "Clearing leaves you in the box",
          from: "def clear():",
          to: "focus(box)",
          text: "The two **Clear** buttons are clicked, so focus would stay on them, and the one in the box goes as it empties. `focus(box)` puts the cursor back in the search, ready for the next try.",
        },
        {
          title: "Marking the match",
          from: "def Highlight(text: str, query: str):",
          to: "span(text[end:])",
          text: "A small component cuts the text in three: before the match, the match in a `mark`, and after it. `mark` is the HTML element made for this. Each row's `Highlight` updates as the query changes, and rows that stay in the list are kept rather than built again, because each is keyed by name.",
        },
        {
          title: "A count that is read out",
          from: "# Read out when it changes",
          to: "p(f\"{len(found)} of {len(PEOPLE)} people\" if wanted",
          text: "`aria_live=\"polite\"` makes screen readers read this line when it changes, after what they are saying, so someone typing hears \"2 of 10 people\" without leaving the box.",
        },
        {
          title: "No results, with a way back",
          from: "else div(",
          to: "\"Clear search\",",
          text: "An empty list says nothing; this says what was searched for, suggests what to try, and offers to start again.",
        },
      ],
      variations: [
        {
          title: "Search on the server",
          text: "For thousands of records, or records the browser shouldn't hold, put the query in a `fetch` URL. It loads again when the query changes, and a slow answer to an old query never replaces a newer one. `quote` makes the query safe in a URL.",
          code: `from urllib.parse import quote

answer, loading, error = fetch(f"/api/people?q={quote(wanted)}" if len(wanted) >= 2 else None)
found = PEOPLE if len(wanted) < 2 else answer or []`,
        },
        {
          title: "Match every word",
          text: "\"eng lead\" finds Ada: each word has to appear somewhere in the name or the role, in any order.",
          code: `words = wanted.lower().split()
found = [
    person for person in PEOPLE
    if all(word in f"{person['name']} {person['role']}".lower() for word in words)
]`,
        },
        {
          title: "Group by team",
          text: "A heading for each team that still has someone in it, in alphabetical order.",
          code: `div(children=[
    div([
        p(team, className="pt-3 text-xs font-semibold uppercase text-zinc-500"),
        ul([Person(person, wanted, key=person["name"]) for person in found if person["team"] == team]),
    ], key=team)
    for team in sorted({person["team"] for person in found})
])`,
        },
      ],
      pitfalls: [
        {
          title: "Calling the setter in on_input",
          text: "`on_input=set_query(query)` calls the setter once, as the page is built, and hands `on_input` what it returns. Pass the setter itself: the event gives it the new value.",
          mistake: "setter_called",
          fix: `input(type="search", value=query, on_input=set_query)`,
        },
        {
          title: "Sorting the list in place",
          text: "`PEOPLE.sort()` would change the list every time the component works out its view, and the list belongs to the whole module. The compiler refuses it. `sorted(PEOPLE)` gives a sorted copy and leaves the original alone.",
          mistake: "sort_in_place",
          fix: `ul([li(name, key=name) for name in sorted(PEOPLE) if query.lower() in name.lower()])`,
        },
        {
          title: "Two clear buttons",
          text: "Chrome and Safari draw their own clear button inside a search box, and it would sit beside this one. The box hides it with `[&::-webkit-search-cancel-button]:appearance-none`.",
        },
        {
          title: "Filtering the whole list on the client",
          text: "Filtering here runs on every key, over every person. That is right for a list the page already has, like this one. Records the user shouldn't see, or too many to send, belong behind a search on the server.",
        },
      ],
      keyboard: [
        { keys: ["Tab"], action: "Into the search box, then to Clear while it has text" },
        { keys: ["Escape"], action: "Empty the search" },
      ],
      related: ["search-in-url", "api-list", "server-table"],
    },
  },
  { id: "search-in-url", number: 5, title: "Search kept in the URL", summary: "The search lives in the link, so it can be shared and survives a reload and Back.", category: "forms", level: "Intermediate" },
  { id: "dependent-dropdowns", number: 6, title: "Dependent dropdowns", summary: "Pick a country and the cities change; the city resets when the country does.", category: "forms", level: "Beginner" },
  { id: "add-remove-rows", number: 7, title: "Add and remove rows", summary: "Invoice lines you add and delete, with totals that update as you type.", category: "forms", level: "Intermediate" },
  {
    id: "api-list",
    number: 8,
    title: "Load a list from an API",
    summary: "Placeholder rows while it loads, an error with Try again, and a Refresh that keeps the list on screen.",
    category: "server",
    level: "Beginner",
    ready: {
      exportName: "Orders",
      server: true,
      intro:
        "A list of recent orders from a server, with totals worked out from it and every state a real list has. Placeholder rows hold the shape of the list while it first loads. If the server can't be reached, a message says so with a **Try again** button. **Refresh** reloads in place: the list stays on screen, and if the refresh fails, the old list stays with a note saying so. Use the controls under the preview to slow the network or take the server down.",
      uses: [
        { label: "fetch", href: "/docs/fetching" },
        { label: "retries=", href: "/docs/learn/network-failures" },
        { label: "Computed values", href: "/docs/computed" },
        { label: "Lists and keys", href: "/docs/lists" },
        { label: "Avatar", href: "/components/avatar" },
        { label: "Skeleton", href: "/components/skeleton" },
        { label: "Badge", href: "/components/badge" },
        { label: "Button", href: "/components/button" },
      ],
      frameHeight: 560,
      keyLines: [
        {
          title: "One line loads the list",
          from: "orders, loading, error, reload = fetch(",
          to: "orders, loading, error, reload = fetch(",
          before: 1,
          text: "`fetch` starts as the component appears and gives four values that stay up to date: the orders (`None` until the first answer), whether a request is out, the error if one failed, and `reload`, which fetches again. `retries=2` tries a busy server or a dropped connection twice more, after half a second and then a second, before it counts as an error.",
        },
        {
          title: "Four states, worked out from three values",
          from: "if orders is None:",
          to: 'phase = "list" if orders else "empty"',
          text: "Nothing loaded yet and a request out: placeholders. Nothing loaded and the request failed: the error. Then a list, or an empty one. `phase` is worked out again whenever `orders`, `loading` or `error` changes, so there is no step that sets it, and none to forget.",
        },
        {
          title: "A refresh keeps what you had",
          from: "if loading and orders is None:",
          to: 'status = ""',
          text: "While a refresh is out, `fetch` keeps the last answer in `orders`, so the list stays put instead of flashing back to placeholders. A failed refresh does the same: the list stays, and the line above it says it couldn't refresh. `aria_live` has screen readers read that line when it changes.",
        },
        {
          title: "The view picks by phase",
          from: 'if phase == "loading"',
          to: 'children=[OrderRow(order, key=order["id"])',
          before: 5,
          text: "An element can't be kept in a variable, so the choice is made in the view, as a chain of conditional expressions. Only the branch that shows is on the page; when `phase` changes, spidder swaps that part and leaves the header and the button alone. The placeholder rows are hidden from screen readers, which hear the status line instead.",
        },
        {
          title: "Each row is keyed by its order",
          from: "children=[OrderRow(order, key=order[\"id\"])",
          to: "children=[OrderRow(order, key=order[\"id\"])",
          text: "When a refresh brings a new order, spidder adds one row at the top and keeps the others, because each row's `key` is its order's id. Without a key, or with the row's position as the key, every row below the new one would be rewritten.",
        },
      ],
      variations: [
        {
          title: "Use AsyncView",
          text: "`AsyncView` from spidder.ui shows a spinner while loading, an error with Retry, and its children once the data is there: the same states, in one line, without the placeholder rows.",
          code: `AsyncView(
    loading and orders is None, error if orders is None else None, on_retry=reload,
    children=ul([OrderRow(order, key=order["id"]) for order in orders or []]),
)`,
        },
        {
          title: "Refresh by itself",
          text: "Reload every 30 seconds while the list is on the page. `every` stops by itself when the component leaves.",
          code: `from spidder import every

every(30, lambda: reload())`,
        },
        {
          title: "Filter on the server",
          text: "Put state in the URL and `fetch` reloads when it changes, with no dependency list. A slow answer to an old filter never replaces a newer one.",
          code: `status_filter, set_status_filter = state("all")
orders, loading, error, reload = fetch(f"/api/orders?status={status_filter}", retries=2)`,
        },
      ],
      pitfalls: [
        {
          title: "Keeping an element in a variable",
          text: "Building `body = ul(...)` in an `if` and putting `body` in the view is how you would do it in many frameworks. In spidder the view is built once and its parts swap in place, so an element has to be written where it appears. Work out a value, such as `phase`, and choose with it in the view.",
          mistake: "element_value",
          fix: `phase = "loading" if loading else "list"

return Card(children=[
    p("Loading…") if phase == "loading" else ul([...]),
])`,
        },
        {
          title: "One name for what fetch gives",
          text: "`fetch` gives the data and the state of the request together, so a page can say it is loading or that it failed. Unpack them all.",
          mistake: "fetch_one_name",
          fix: `orders, loading, error, reload = fetch("/api/orders")`,
        },
        {
          title: "Showing placeholders on every refresh",
          text: "Testing `loading` alone would wipe the list back to placeholders each time you press Refresh. Test `orders is None` too: placeholders only until the first answer.",
        },
        {
          title: "Retrying what isn't worth it",
          text: "`retries=` tries again only on network failures and the statuses that mean \"try later\" (408, 429, 500, 502, 503, 504). A 404 is an answer, and comes back at once. Keep the count small: the user is waiting while it tries.",
        },
      ],
      keyboard: [
        { keys: ["Tab"], action: "To Refresh, or to Try again after an error" },
        { keys: ["Enter"], action: "Press the focused button" },
      ],
      related: ["crud", "load-more", "live-refresh"],
    },
  },
  {
    id: "crud",
    number: 9,
    title: "Create, edit and delete",
    summary: "post, put and delete, with the list refreshed after each.",
    category: "server",
    level: "Intermediate",
    ready: {
      exportName: "Contacts",
      server: true,
      intro:
        "A contact list on a server that you can add to, edit in place and delete from. Each change is one request: `post` to add, `put` to save an edit, `delete` to remove. When the server says yes, the list loads again, so it always shows what the server holds. When it says no, the row or the form says why in words, such as an email that is already on the list. Use the controls under the preview to slow the network or take the server down.",
      uses: [
        { label: "post, put and delete", href: "/docs/sending" },
        { label: "fetch", href: "/docs/fetching" },
        { label: "Callbacks", href: "/docs/callbacks" },
        { label: "Lists and keys", href: "/docs/lists" },
        { label: "focus()", href: "/docs/learn/accessibility" },
        { label: "TextField", href: "/components/text-field" },
        { label: "Avatar", href: "/components/avatar" },
        { label: "Button", href: "/components/button" },
      ],
      frameHeight: 520,
      keyLines: [
        {
          title: "Each change is a request you name once",
          from: "# Each row saves and deletes at its own address.",
          to: "remove, removing, remove_error = delete(",
          text: "`put` and `delete` don't send anything yet. Each gives a function that sends, whether a request is out, and the error if one failed. `save(body)` sends the body as JSON; `remove()` sends nothing. `then=` runs once the server says yes, with its answer. While a request is out, calling the function again does nothing, so a double click never saves twice.",
        },
        {
          title: "After each change, the list loads again",
          from: "def added(contact):",
          to: "create, creating, create_error = post(",
          text: "The server decides the new contact's id and tidies what it was sent, so the list asks it again rather than guessing. `reload` is the fourth value `fetch` gave. The rows pass it down as `on_changed`, so a row can refresh the list it sits in without knowing anything about it.",
        },
        {
          title: "Turning a status into words",
          from: "def problem(error: str) -> str:",
          to: "return f\"That didn't go through",
          text: "A failed request's error starts with its status, such as `409 Conflict`, and from 0.19.1 goes on with what the server said, if it said something short: `409 Conflict: email already used`. Match on the status, which is the same from any server, and turn the ones you expect into sentences for the user. For the rest, the whole error, server's words and all, is the best you can show.",
        },
        {
          title: "Edit in place",
          from: "on_submit=submit,",
          to: "else div(",
          before: 1,
          text: "Each row has its own `editing`, and shows the form or the contact by it. **Edit** copies the contact into the fields first, so Cancel and then Edit again starts from what the server holds, not from a half-made change.",
        },
        {
          title: "Keyboard focus follows the change",
          from: "def edit():",
          to: "on_changed()",
          text: "Pressing **Edit** takes its own button off the page, so without help the focus would fall back to the top. `focus()` moves it once the page has updated: into the name field when the form opens, and back to the row when it closes, so the next Tab reaches **Edit** again.",
        },
        {
          title: "Each row keeps its own state, by key",
          from: "children=[ContactRow(contact, key=contact[\"id\"]",
          to: "children=[ContactRow(contact, key=contact[\"id\"]",
          text: "A row's `editing`, its fields and its requests belong to the contact it shows, because `key` is the contact's id. Delete the row above one you are editing, and your half-made change stays with the right contact.",
        },
      ],
      variations: [
        {
          title: "Hide a deleted row at once",
          text: "`optimistic=` runs as the request goes. Here it hides the row straight away; if the server says no, spidder puts `gone` back to `False` and the row returns with the error.",
          code: `gone, set_gone = state(False)
remove, removing, remove_error = delete(
    f"/api/contacts/{contact['id']}",
    optimistic=lambda body: set_gone(True),
    then=lambda answer: on_changed(),
)

return li(hidden=gone, className="py-3", children=[...])`,
        },
        {
          title: "Send only what changed",
          text: "With `patch` and a PATCH route on the server, an edit sends only the fields that are different, and saving with no change just closes the form.",
          code: `save, saving, save_error = patch(f"/api/contacts/{contact['id']}", then=lambda saved: done())

def submit():
    if name.strip() and email_ok(email):
        changes = {}
        if name.strip() != contact["name"]:
            changes["name"] = name.strip()
        if email.strip() != contact["email"]:
            changes["email"] = email.strip()
        if changes:
            save(changes)
        else:
            set_editing(False)`,
        },
        {
          title: "Ask before deleting",
          text: "A `Dialog` between the button and the request. The [Projects table](/docs/learn/practice/projects) practice project builds one step by step. **Delete with undo** is the other way: no question first, and a few seconds to take it back.",
          code: `asking, set_asking = state(False)

Button("Delete", on_click=lambda: set_asking(True), variant="ghost", size="sm"),
Dialog(
    f"Delete {contact['name']}?",
    on_close=lambda: set_asking(False),
    size="sm",
    tone="danger",
    children=div(className="flex justify-end gap-2", children=[
        Button("Cancel", variant="secondary", on_click=lambda: set_asking(False)),
        Button("Delete", variant="danger", loading=removing, on_click=lambda: remove()),
    ]),
) if asking else None,`,
        },
      ],
      pitfalls: [
        {
          title: "Adding the new contact to the list yourself",
          text: "`contacts.append(contact)` would change the list `fetch` gave in place, and the compiler refuses it. Load the list again instead: the server's copy has the id it chose and anything it tidied.",
          mistake: "append_to_list",
          fix: `def added(contact):
    reload()`,
        },
        {
          title: "Showing the server's message",
          text: "From 0.19.1 the error carries the server's message after the status, when the server sends a short one: as JSON `detail` (FastAPI's), `message` or `error`, or as plain text. Show it as it is only if your server writes its messages for people. Otherwise match on the status, as `problem` does: the words are the server's to change, and an HTML error page never comes through.",
        },
        {
          title: "Keying rows by position",
          text: "With `key=i` from `enumerate`, a row's state belongs to a place in the list, not to a contact. Delete the first contact and everyone moves up a place: an edit open on the second is lost, because the second place is gone, and the contact who moves into the first place gets that row's state. Key each row by the contact's id.",
        },
      ],
      keyboard: [
        { keys: ["Tab"], action: "Through the form, then each row's Edit and Delete" },
        { keys: ["Enter"], action: "Add, or save an edit, from any field" },
        { keys: ["Shift", "Tab"], action: "Back to the previous control" },
      ],
      related: ["api-list", "undo-delete", "bulk-actions"],
    },
  },
  { id: "like-button", number: 10, title: "Instant like button", summary: "Updates at once, and rolls back if the server says no.", category: "server", level: "Intermediate" },
  { id: "server-table", number: 11, title: "Sorting and paging on the server", summary: "Click a column and the server sorts: ?sort= and ?page= ask for one page of rows at a time.", category: "server", level: "Intermediate" },
  { id: "list-detail", number: 12, title: "List and detail page", summary: "/products/42 loads that one item, with a link back to the list.", category: "server", level: "Intermediate" },
  { id: "load-more", number: 13, title: "Load more", summary: "Fetch the next page below the last, and hide the button at the end.", category: "server", level: "Beginner" },
  { id: "profile-picture", number: 14, title: "Change your profile picture", summary: "The server checks the type and size, and the new picture shows everywhere it appears.", category: "server", level: "Intermediate" },
  {
    id: "pages-with-menu",
    number: 15,
    title: "Pages with a menu",
    summary: "An app shell: a sidebar that marks where you are, a breadcrumb, a Router and a 404 page.",
    category: "structure",
    level: "Beginner",
    ready: {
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
  },
  { id: "login-gate", number: 16, title: "Login gate", summary: "Private pages send you to log in, then back where you were.", category: "structure", level: "Advanced" },
  { id: "shared-cart", number: 17, title: "Shared cart across pages", summary: "Add on one page, and the count in the header updates everywhere.", category: "structure", level: "Intermediate" },
  { id: "page-titles", number: 18, title: "Page titles and focus", summary: "Each page names the browser tab, and focus moves to its heading so screen readers announce the change.", category: "structure", level: "Intermediate" },
  { id: "load-pages-on-visit", number: 19, title: "Load each page when it's visited", summary: "spidder build --split gives each page a file of its own, fetched the first time it shows.", category: "structure", level: "Intermediate" },
  { id: "when-something-breaks", number: 20, title: "When something breaks", summary: "A friendly error page instead of a blank screen.", category: "structure", level: "Intermediate" },
  { id: "undo-delete", number: 21, title: "Delete with undo", summary: "The row goes at once, and a toast offers Undo for a few seconds before it's final.", category: "ui", level: "Intermediate" },
  { id: "unsaved-changes", number: 22, title: "Unsaved changes", summary: "A Save bar that appears only when something changed, with Discard to go back.", category: "ui", level: "Intermediate" },
  { id: "bulk-actions", number: 23, title: "Select many, act on all", summary: "Checkboxes, Select all, and actions that apply to every row picked.", category: "ui", level: "Intermediate" },
  { id: "session-timeout", number: 24, title: "Session timeout warning", summary: "A minute before signing out, ask \"Still there?\" with a Stay signed in button.", category: "ui", level: "Intermediate" },
  { id: "live-refresh", number: 25, title: "Live data that refreshes itself", summary: "Reloads every 30 seconds, with a pause button and a \"last updated\" time.", category: "ui", level: "Intermediate" },
  { id: "cart-totals", number: 26, title: "Shopping cart totals", summary: "Quantities, a discount code, and money formatted properly.", category: "ui", level: "Beginner" },
  { id: "booking-dates", number: 27, title: "Booking dates", summary: "Check-in and check-out, a count of nights, and no dates in the past.", category: "ui", level: "Intermediate" },
  { id: "remember-settings", number: 28, title: "Remember settings across visits", summary: "Save to the browser's local storage through @js.", category: "browser", level: "Intermediate" },
  { id: "copy-to-clipboard", number: 29, title: "Copy to clipboard", summary: "A copy button that says \"Copied!\" for two seconds.", category: "browser", level: "Beginner" },
  { id: "chart", number: 30, title: "A chart from your data", summary: "Chart.js through @js, redrawn when the data changes.", category: "browser", level: "Advanced" },
];

export type ReadyRecipe = Recipe & { ready: NonNullable<Recipe["ready"]> };

export const readyRecipes = recipes.filter((r): r is ReadyRecipe => r.ready !== undefined);

export function recipeHref(id: string): string {
  return `/cookbook/${id}`;
}

export function categoryOf(id: CategoryId) {
  return categories.find((c) => c.id === id)!;
}

/** The lines of `code` a KeyLines names, 1-based and inclusive. Throws if they aren't there, so a stale excerpt fails the build. */
export function linesOf(code: string, keyLines: KeyLines): { start: number; end: number } {
  const lines = code.split("\n");
  const found = lines.findIndex((l) => l.includes(keyLines.from));
  if (found === -1) throw new Error(`cookbook: "${keyLines.from}" is not in the recipe`);
  const end = lines.findIndex((l, i) => i >= found && l.includes(keyLines.to));
  if (end === -1) throw new Error(`cookbook: "${keyLines.to}" is not after "${keyLines.from}"`);
  return { start: found + 1 - (keyLines.before ?? 0), end: end + 1 };
}
