/** The written-up recipes of "Data from a server", by id: what each adds to its line in src/lib/cookbook.ts. */
import type { RecipeReady } from "@/lib/cookbook";

export const server: Record<string, RecipeReady> = {
  "api-list": {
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
        to: 'className="divide-y divide-zinc-100 dark:divide-zinc-800",',
        before: 5,
        text: "An element can't be kept in a variable, so the choice is made in the view, as a chain of conditional expressions. Only the branch that shows is on the page; when `phase` changes, spidder swaps that part and leaves the header and the button alone. The placeholder rows are hidden from screen readers, which hear the status line instead.",
      },
      {
        title: "Each row is keyed by its order",
        from: "[OrderRow(order, key=order[\"id\"])",
        to: "[OrderRow(order, key=order[\"id\"]) for order in orders],",
        text: "When a refresh brings a new order, spidder adds one row at the top and keeps the others, because each row's `key` is its order's id. Without a key, or with the row's position as the key, every row below the new one would be rewritten.",
      },
    ],
    variations: [
      {
        title: "Use AsyncView",
        text: "`AsyncView` from spidder.ui shows a spinner while loading, an error with Retry, and its children once the data is there: the same states, in one line, without the placeholder rows.",
        code: `AsyncView(
    loading and orders is None,
    error if orders is None else None,
    ul([OrderRow(order, key=order["id"]) for order in orders or []]),
    on_retry=reload,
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

return Card(
    "Recent orders",
    p("Loading…") if phase == "loading" else ul([...]),
)`,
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
  "crud": {
    exportName: "Contacts",
    server: true,
    intro:
      "A contact list on a server that you can add to, edit in place and delete from. Each change is one request: `post` to add, `put` to save an edit, `delete` to remove. When the server says yes, the list loads again, so it always shows what the server holds, and a new contact gets a toast, since it may land out of sight. When it says no, the row or the form says why in words, such as an email that is already on the list. Use the controls under the preview to slow the network or take the server down.",
    uses: [
      { label: "post, put and delete", href: "/docs/sending" },
      { label: "fetch", href: "/docs/fetching" },
      { label: "Callbacks", href: "/docs/callbacks" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Toast", href: "/components/toast" },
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
        text: "The server decides the new contact's id and tidies what it was sent, so the list asks it again rather than guessing. `added` also notes the name for the toast, and counts the adds, so each one starts a new toast. `reload` is the fourth value `fetch` gave. The rows pass it down as `on_changed`, so a row can refresh the list it sits in without knowing anything about it.",
      },
      {
        title: "Turning a status into words",
        from: "def problem(error: str) -> str:",
        to: "return f\"That didn't go through",
        text: "A failed request's error starts with its status, such as `409 Conflict`, and from 0.19.1 goes on with what the server said, if it said something short: `409 Conflict: email already used`. Match on the status, which is the same from any server, and turn the ones you expect into sentences for the user. For the rest, the whole error, server's words and all, is the best you can show.",
      },
      {
        title: "Edit in place",
        from: "TextField(name, on_input=set_name, label=\"Name\", id=f\"{row}-name\"",
        to: "else div(",
        before: 2,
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
        from: "[ContactRow(contact, key=contact[\"id\"]",
        to: "[ContactRow(contact, key=contact[\"id\"], on_changed=reload) for contact in contacts],",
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

return li(..., hidden=gone, className="py-3")`,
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
    lambda: set_asking(False),
    div(
        Button("Cancel", variant="secondary", on_click=lambda: set_asking(False)),
        Button("Delete", variant="danger", loading=removing, on_click=lambda: remove()),
        className="flex justify-end gap-2",
    ),
    size="sm",
    tone="danger",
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
  },  "like-button": {
    exportName: "Feed",
    server: true,
    intro:
      "A team feed where the heart fills in and the count goes up the moment you press it, before the server has answered. The request goes out behind it with `optimistic=`. If the server says no, or can't be reached, spidder puts the heart and the count back by itself, and the post says why. The last post has been deleted on the server, so liking it shows the rollback. Use the controls under the preview to slow the network or take the server down.",
    uses: [
      { label: "put and optimistic=", href: "/docs/sending" },
      { label: "fetch", href: "/docs/fetching" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "aria-pressed", href: "/docs/learn/accessibility" },
      { label: "Avatar", href: "/components/avatar" },
      { label: "Skeleton", href: "/components/skeleton" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 840,
    keyLines: [
      {
        title: "Show it before the server answers",
        from: "def show(sent):",
        to: "set_likes(likes + (1 if sent",
        text: "`show` gets the body that is about to be sent, `{\"liked\": True}` or `False`, and changes the page to match: the heart fills in and the count moves by one. Nothing here waits for the network, so a tap feels instant even on a slow phone.",
      },
      {
        title: "Take the server's word, or go back",
        from: "def settle(answer):",
        to: "like, liking, like_error = put(",
        text: "`optimistic=show` runs `show` as the request goes. When the answer comes, `then=settle` takes the server's count, which also has everyone else's likes in it. If the request fails, each value `show` set goes back to what it was, unless something has changed it since. You don't keep a copy of the old values or write an undo: spidder does both.",
      },
      {
        title: "A toggle that screen readers understand",
        from: "aria_pressed=",
        to: '+ ("bg-rose-50 dark:bg-rose-500/10 text-rose-700',
        before: 5,
        text: "`aria-pressed` makes the button a toggle, so a screen reader says \"Like, toggle button, pressed\". The visible label is only a count, so a hidden \"Like\" names the button, and the heart, which is decoration, is hidden from screen readers.",
      },
      {
        title: "Say why it went back",
        from: "problem(like_error),",
        to: "if like_error",
        before: 1,
        text: "A like that quietly undoes itself looks like a bug. When the request fails, the post says why, in words: the post was deleted (404), you're signed out (401), or the connection dropped. `role=\"alert\"` has screen readers read it out.",
      },
    ],
    variations: [
      {
        title: "Wait for the server",
        text: "For a change that mustn't look done before it is, such as a payment or a vote that is counted once, leave out `optimistic=`. The button is disabled while the request is out, and the page changes when the server says yes.",
        code: `def saved(answer):
    set_liked(answer["liked"])
    set_likes(answer["likes"])

like, liking, like_error = put(f"/api/posts/{post['id']}/like", then=saved)

button(
    Heart(liked),
    span("Like", className="sr-only"),
    span(count_label(likes)),
    type="button",
    aria_pressed="true" if liked else "false",
    disabled=liking,
    on_click=lambda: like({"liked": not liked}),
)`,
      },
      {
        title: "Like and unlike as two requests",
        text: "Some APIs use `POST` to like and `DELETE` to unlike. Declare both, each with its own `optimistic=`, and pick one in the click handler.",
        code: `def show(on: bool):
    set_liked(on)
    set_likes(likes + (1 if on else -1))

address = f"/api/posts/{post['id']}/like"
like_it, liking, like_error = post(address, optimistic=lambda body: show(True))
unlike, unliking, unlike_error = delete(address, optimistic=lambda body: show(False))

button(on_click=lambda: unlike() if liked else like_it(), ...)`,
      },
    ],
    pitfalls: [
      {
        title: "Sending from the click handler",
        text: "`put()` is declared in the component's body, like `state`, once for each post. What it gives you is a function, and the click calls that function.",
        mistake: "request_in_click",
        fix: `like, liking, like_error = put(f"/api/posts/{post_id}/like", optimistic=show)

button(on_click=lambda: like({"liked": not liked}), ...)`,
      },
      {
        title: "Calling the function you pass to optimistic=",
        text: "`optimistic=set_count(count + 1)` calls the setter as the component is built, once, and passes what it returns. Pass a function instead, and spidder calls it each time the request goes.",
        mistake: "optimistic_called",
        fix: `like, liking, like_error = put(
    f"/api/posts/{post_id}/like",
    optimistic=lambda body: set_count(count + 1),
)`,
      },
      {
        title: "Keeping your own count",
        text: "Without `then=`, the count stays at your guess: other people's likes don't show until the page reloads. Let the server's answer have the last word.",
      },
      {
        title: "Optimistic for things that can't be taken back",
        text: "Showing a like early is safe, because taking it back costs nothing. Don't show an email as sent, or an order as paid, before the server says so: if it fails, the person has already moved on.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To each post's like button" },
      { keys: ["Enter"], action: "Like, or unlike, the focused post" },
      { keys: ["Space"], action: "The same as Enter" },
    ],
    related: ["crud", "undo-delete", "api-list"],
  },
  "server-table": {
    exportName: "Invoices",
    server: true,
    intro:
      "A table of invoices that the server sorts, filters and pages. A click on a column's header asks for `?sort=`, the pages below ask for `?page=`, and the tabs ask for `?status=`, so only the eight rows on show reach the browser. The page on screen stays, dimmed, while the next one loads, and a page that fails says so above the table you still have. Use the controls under the preview to slow the network or take the server down.",
    uses: [
      { label: "fetch", href: "/docs/fetching" },
      { label: "retries=", href: "/docs/learn/network-failures" },
      { label: "Callbacks", href: "/docs/callbacks" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Pagination", href: "/components/pagination" },
      { label: "Tabs", href: "/components/tabs" },
      { label: "Table", href: "/components/table" },
      { label: "Badge", href: "/components/badge" },
    ],
    frameHeight: 800,
    keyLines: [
      {
        title: "Every choice is part of the address",
        from: "status, set_status = state(\"All\")",
        to: "answer, loading, error, reload = fetch(",
        text: "The filter, the sort and the page are state, and the URL is an f-string that reads all three. When one changes, `fetch` asks for the new page by itself: there is no dependency list, and no code that runs after a click to load. If you click faster than the server answers, a late answer to an old click is dropped, so the table never shows a sort you've moved on from.",
      },
      {
        title: "Sort by a column, then turn it round",
        from: "def next_sort(current: str, key: str)",
        to: 'return "none"',
        text: "The sort is one string the server understands: `amount` for smallest first, `-amount` for largest first. A first click on a column sorts by it; the next click turns it round. `direction` turns the same string into the column's `aria-sort`, so a screen reader says how the table is sorted.",
      },
      {
        title: "A new sort starts at page 1",
        from: "def sort_by(key: str):",
        to: "starts again at its first page.",
        text: "Page 4 of invoices sorted by date isn't page 4 of the same invoices sorted by amount, and filtering to Draft may leave only one page. So a new sort or filter goes back to page 1. Two setters in one handler make one change to the page, and one request.",
      },
      {
        title: "The old page stays while the next one loads",
        from: 'tbody([LoadingRow(key=str(n)) for n in range(PAGE_SIZE)]',
        to: 'className="transition-opacity "',
        text: "Placeholder rows show only before the first answer. After that, while the next page loads, `fetch` keeps the last answer, so the rows stay where they are, dimmed, and the table doesn't jump. `aria-busy` tells screen readers the table is changing.",
      },
      {
        title: "A failed page keeps the one you had",
        from: "span(f\"Couldn't load page {page}",
        to: "if error and answer is not None",
        before: 4,
        text: "If page 2 doesn't load, page 1 is still worth showing. The note above the table says which page failed and offers **Try again**, which is `reload`: the same address, asked again. Only when nothing has loaded yet does the error take the table's place.",
      },
    ],
    variations: [
      {
        title: "Keep the sort and the page in the address bar",
        text: "Read the choices from the page's own URL with `location()`, and change them with `navigate()`. A link then opens the same view, and Back goes to the sort before. The page needs a `Router`, or a host that serves it for any query.",
        code: `from urllib.parse import urlencode

path, query = location()
status = query.get("status", "All")
sort = query.get("sort", "-issued")
page = int(query.get("page", "1"))
answer, loading, error, reload = fetch(f"/api/invoices?status={status.lower()}&sort={sort}&page={page}")

def go(changes: dict):
    navigate("?" + urlencode({"status": status, "sort": sort, "page": page} | changes))

def sort_by(key: str):
    go({"sort": next_sort(sort, key), "page": 1})`,
      },
      {
        title: "Let people choose the page size",
        text: "One more value in the URL, and the server pages by it. A new size starts at page 1, as a new sort does.",
        code: `size, set_size = state("8")
answer, loading, error, reload = fetch(
    f"/api/invoices?status={status.lower()}&sort={sort}&page={page}&size={size}"
)

def resize(chosen: str):
    set_size(chosen)
    set_page(1)

Select(size, ["8", "25", "50"], on_change=resize, label="Rows per page")`,
      },
      {
        title: "Search on the server too",
        text: "Typed text goes in the URL through `urlencode`, so an `&` or a `#` in it stays part of the search. Each keystroke asks again; `fetch` drops the answers to the ones before, so the rows always match the box.",
        code: `from urllib.parse import urlencode

search, set_search = state("")
answer, loading, error, reload = fetch(
    f"/api/invoices?{urlencode({'q': search, 'status': status.lower(), 'sort': sort, 'page': page})}"
)

def find(text: str):
    set_search(text)
    set_page(1)

TextField(search, on_input=find, label="Search invoices", icon="search")`,
      },
    ],
    pitfalls: [
      {
        title: "Fetching from the click handler",
        text: "`fetch` is declared in the body and loads whatever its URL says. A click changes the state the URL reads, and the new page follows.",
        mistake: "fetch_on_click",
        fix: `sort, set_sort = state("-issued")
answer, loading, error, reload = fetch(f"/api/invoices?sort={sort}&page=1")

button("Amount", on_click=lambda: set_sort("amount"))`,
      },
      {
        title: "Passing params=",
        text: "`fetch` has no `params=`. Write the query into the URL, which is also what makes it fetch again when a value changes.",
        mistake: "params_keyword",
        fix: `answer, loading, error = fetch(f"/api/invoices?sort={sort}&page={page}")`,
      },
      {
        title: "Staying on page 5 after a new filter",
        text: "Keep the page when the filter changes and you can ask for page 5 of a list that now has one page. Set the page back to 1 in the same handler that changes the filter or the sort.",
      },
      {
        title: "Sorting by whatever the URL says",
        text: "`?sort=` comes from the browser, so anyone can put anything in it. The server should allow only the columns it knows, as `server.py` does with a 422, and never paste the value into SQL.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the filters, each column header, then the pages" },
      { keys: ["←", "→"], action: "Move between the filters and show that one" },
      { keys: ["Enter"], action: "Sort by the focused column, or turn it round" },
    ],
    related: ["dataframe-table", "load-more", "search-in-url"],
  },
  "dataframe-table": {
    exportName: "Orders",
    server: true,
    intro:
      "A pandas DataFrame of 1,240 orders, shown eight at a time. The rows stay on the server: `table_route` answers for one page, sorted and searched, and `DataTable` shows it. Download saves every order that matches the search as a file Excel opens, and View opens one order. Watch the requests under the preview as you sort, type and turn the page, and slow the network or take the server down to see what people see then.",
    uses: [
      { label: "Tables from your server", href: "/docs/server-tables" },
      { label: "DataTable", href: "/components/data-table" },
      { label: "Props that build elements", href: "/docs/builders" },
      { label: "Dialog", href: "/components/dialog" },
      { label: "Button", href: "/components/button" },
      { label: "mock_fetch", href: "/docs/testing#server" },
    ],
    frameHeight: 760,
    keyLines: [
      {
        title: "The table asks for the rows",
        from: "DataTable(",
        to: "page_size=8,",
        text: "There is no `fetch` and no state for the page, the sort or the search: `DataTable` has them. It asks `/api/orders` for one page, and again when someone sorts, searches or turns the page. The rows on screen stay until the next ones arrive.",
      },
      {
        title: "Only the columns that look different",
        from: "COLUMNS = [",
        to: '{"key": "view"',
        text: "The server says which columns there are, with their labels and types, so Order and Placed aren't here. These three get an avatar, a coloured badge, and dollars. `format` takes a function by its name, and changes only what is shown: the server still sorts by the number.",
      },
      {
        title: "A column of your own",
        from: "cell=lambda order, key: Button(",
        to: 'if key == "view" else None,',
        text: "The server doesn't send a `view` column, so it comes last, and `cell` fills it. The lambda is given the row, so the button knows which order it opens. For every other column it gives `None`, which means the table's own cell.",
      },
      {
        title: "The order is already here",
        from: "Dialog(",
        to: ") if chosen else None,",
        text: "The dialog shows the row that was clicked, so it opens at once, with nothing to load. Only the listed columns are in it. For more than those, `fetch` that one order in the dialog.",
      },
    ],
    variations: [
      {
        title: "Ask for a login",
        text: "Anyone who can open the address gets the data, so give `table_route` your login check, as you would any other route. The table sends the token, and says \"You need to sign in to see this.\" without a good one.",
        code: `# server.py
table_route(
    app, "/api/orders", df,
    columns=["order", "placed", "customer", "status", "total"],
    dependencies=[Depends(signed_in)],
)

# app.py
DataTable("/api/orders", label="Orders", headers={"Authorization": f"Bearer {token}"})`,
      },
      {
        title: "Read it from a database",
        text: "Pass a function instead of the DataFrame, and it is called for each request, so new orders show. The query needs an `ORDER BY`: without one, an order can be on two pages, or on none.",
        code: `def orders():
    return pd.read_sql("SELECT * FROM orders ORDER BY id", database)

table_route(app, "/api/orders", orders, columns=["order", "placed", "customer", "status", "total"])`,
      },
      {
        title: "Without pandas",
        text: "A list of dicts works the same, and pandas needn't be installed.",
        code: `ORDERS = [{"order": 1001, "customer": "Ada Lovelace", "total": 9.5}, ...]

table_route(app, "/api/orders", ORDERS, columns=["order", "customer", "total"])`,
      },
    ],
    pitfalls: [
      {
        title: "Making the route in the app's file",
        text: "`table_route` runs on your server, where the DataFrame is. The app's file is compiled for the browser, which has neither, so keep them in two files.",
        mistake: "import_server",
        fix: `# server.py
table_route(app, "/api/orders", df, columns=["order", "customer", "total"])

# app.py
DataTable("/api/orders", label="Orders")`,
      },
      {
        title: 'Leaving columns="all" in',
        text: "It is handy on the first day, and sends every column there is: `cost` here, and whatever is added to the DataFrame next month. List the columns before anyone else can open the app.",
      },
      {
        title: "Hiding a column in the app",
        text: "The app's `columns` change how a column looks, not whether it is sent. One people shouldn't see is left out of `table_route`'s list; then nobody can ask for it, or sort by it.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the search, Download, each column header, each View, then the pages" },
      { keys: ["Enter"], action: "Sort by the focused column, turn it round, then stop; or open the order" },
      { keys: ["Esc"], action: "Close the order, and go back to its View button" },
    ],
    related: ["server-table", "sales-dashboard", "list-detail"],
  },
  "list-detail": {
    exportName: "Shop",
    server: true,
    router: true,
    intro:
      "A small shop with a list of products at `/` and a page for each at `/products/42`, which loads that one product from the server. The detail page links back to the list and on to the next product; moving between products keeps the page and fetches only the new one. A number the server doesn't know gets a page that says so, apart from errors that are worth trying again. Use the address bar above the preview, and the controls under it to slow the network or take the server down.",
    uses: [
      { label: "Router", href: "/docs/pages" },
      { label: "Pages, step by step", href: "/docs/learn/pages" },
      { label: "fetch", href: "/docs/fetching" },
      { label: "page_title", href: "/docs/pages" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Skeleton", href: "/components/skeleton" },
      { label: "Badge", href: "/components/badge" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 760,
    keyLines: [
      {
        title: "The table of pages",
        from: 'Router({"/": Products',
        to: 'Router({"/": Products',
        text: "Each path names a component. `<id>` matches one part of the path and is handed to `Product` as its `id` prop. An address that matches nothing gets `NotFound`. Links to these paths change the page without reloading it.",
      },
      {
        title: "The page fetches what its address names",
        from: "def Product(id: str):",
        to: "missing = error is not None",
        text: "The URL reads `id`, so when you follow **Next** from `/products/43` to `/products/44`, the page stays and only the fetch runs again. While it is out, `product` keeps the last answer. The tab's title follows the product with `page_title`.",
      },
      {
        title: "Not found is an answer, not an error",
        from: "h1(\"We couldn't find that product\"",
        to: "if error and product is None",
        before: 3,
        text: "A 404 means the product isn't there, and asking again won't change that, so the page says so and links back to the list. Any other failure, such as a server that's down, gets **Try again**.",
      },
      {
        title: "The next product loads in place",
        from: "# Dimmed while the next product loads",
        to: "className=\"mt-6 grid gap-8 transition-opacity",
        text: "Placeholders show only before the first product. Moving to the next one dims the product you were reading until the new one comes, so the page doesn't flash back to grey boxes.",
      },
      {
        title: "Each card is one plain link",
        from: "href=f\"/products/{product['id']}\"",
        to: "aria_label=f\"{product['name']}",
        text: "A real `a` with an `href`, so it opens in a new tab, shows its address on hover and works from the keyboard. One `aria-label` names the whole card, so a screen reader hears \"Felt desk mat, $56.00\" and not each piece of the card.",
      },
    ],
    variations: [
      {
        title: "Don't ask about ids that can't exist",
        text: "A URL of `None` fetches nothing. If the shop's ids are numbers, `/products/abc` can be turned away without a request.",
        code: `product, loading, error, reload = fetch(f"/api/products/{id}" if id.isdigit() else None)
missing = not id.isdigit() or (error is not None and error.startswith("404"))`,
      },
      {
        title: "Send an old address to the new one",
        text: "Keep old links working: a page at the old path that moves on as it appears. `replace=True` takes the old visit's place, so Back doesn't land on it again.",
        code: `@component
def OldProduct(id: str):
    on_mount(lambda: navigate(f"/products/{id}", replace=True))
    return p("Moving…")

Router({"/": Products, "/products/<id>": Product, "/item/<id>": OldProduct}, not_found=NotFound)`,
      },
    ],
    pitfalls: [
      {
        title: "Declaring the id as a number",
        text: "Everything in a URL is text, so `<id>` arrives as a string. Declare it `id: str`, and convert it in the component if you need a number.",
        mistake: "id_as_int",
        fix: `@component
def Product(id: str):
    product, loading, error, reload = fetch(f"/api/products/{id}")`,
      },
      {
        title: "A path parameter with another name",
        text: "The name in the path is the name of the prop it fills. The compiler checks each one against the component.",
        mistake: "param_name",
        fix: `Router({"/products/<id>": Product})`,
      },
      {
        title: "Treating every error as not found",
        text: "Only a 404 means the product isn't there. A timeout or a 503 says nothing about the product, and \"not found\" would send people away from a page that exists. Match the status, as `missing` does.",
      },
      {
        title: "A click handler in place of a link",
        text: "`div(on_click=lambda: navigate(...))` can't be reached with Tab, opened in a new tab or bookmarked. Use `a(href=...)` for anything that goes to a page, and keep `navigate()` for after a form is sent.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To each product, then the links on its page" },
      { keys: ["Enter"], action: "Open the focused product or link" },
    ],
    related: ["pages-with-menu", "page-titles", "server-table"],
  },
  "load-more": {
    exportName: "Activity",
    server: true,
    intro:
      "A workspace's activity log, ten events at a time. **Load more** fetches the next page and adds it below the last; the pages already there stay as they are and aren't fetched again. At the end of the log the button gives way to a note that says so, and a page that fails to load offers to try again without losing the ones above. Use the controls under the preview to slow the network or take the server down.",
    uses: [
      { label: "fetch", href: "/docs/fetching" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Callbacks", href: "/docs/callbacks" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "Avatar", href: "/components/avatar" },
      { label: "Skeleton", href: "/components/skeleton" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 860,
    keyLines: [
      {
        title: "Each page fetches itself",
        from: "def Page(number: int",
        to: "more = answer is not None",
        text: "A `Page` is one page of the log, with its own `fetch`. Its answer says which page it is and how many there are, so the page knows whether another one follows.",
      },
      {
        title: "More pages, not a longer list",
        from: "def Activity():",
        to: "shown, set_shown = state(1)",
        text: "`Activity` keeps one number: how many pages to show. Load more adds one. There's no list of events to add to, so nothing has to be merged, and a page that's already there is never fetched again.",
      },
      {
        title: "Load more moves the focus to what came",
        from: "def more():",
        to: 'focus(f"{log}-{coming}")',
        text: "The button is on the last page, so when another page comes, the button moves down with it. `focus()` puts the keyboard on the new page once it's on screen, so the next Tab goes on from the new events. `coming` is worked out first, because after `set_shown` the handler already reads the new count.",
      },
      {
        title: "Pages keyed by their number",
        from: "div([Page(n, n == shown",
        to: "div([Page(n, n == shown, f\"{log}-{n}\", on_more=more, key=str(n)) for n in range(1, shown + 1)]),",
        text: "Page 1 keeps key `1` however many pages follow it, so spidder adds page 3 below and leaves 1 and 2 alone. Only the last page shows the footer, so there's one Load more on screen.",
      },
      {
        title: "The end of the log, or a page that failed",
        from: 'Button("Try again", on_click=reload',
        to: 'else p("That\'s everything',
        text: "A page that fails offers **Try again**, which asks for that page again; the pages above stay. On the last page the button gives way to a note, so nobody presses Load more and gets nothing.",
      },
    ],
    variations: [
      {
        title: "Follow a cursor instead of page numbers",
        text: "If new events arrive while you read, page numbers shift: page 2 starts one event later, and you see the last event of page 1 twice. With a cursor, each page asks for the events after the last one it was handed.",
        code: `@component
def Page(number: int, after: str, last: bool, anchor: str, on_more: Callable[[str], None]):
    answer, loading, error, reload = fetch(f"/api/activity?after={after}")
    more = answer is not None and answer["next"] != ""
    # Load more: on_click=lambda: on_more(answer["next"])

@component
def Activity():
    cursors, set_cursors = state([""])

    def more(cursor: str):
        coming = len(cursors) + 1
        set_cursors(cursors + [cursor])
        focus(f"{log}-{coming}")

    div(
        [
            Page(n, after, n == len(cursors), f"{log}-{n}", on_more=more, key=after)
            for n, after in enumerate(cursors, 1)
        ],
    )`,
      },
      {
        title: "Say how many are left",
        text: "The answer has the total, so the button can say what pressing it will do.",
        code: `left = answer["total"] - answer["page"] * answer["size"] if answer else 0

Button(f"Load {min(left, answer['size'])} more" if answer else "Load more", on_click=on_more)`,
      },
    ],
    pitfalls: [
      {
        title: "Adding each page to a list in the body",
        text: "The body runs again whenever what it reads changes, so it can't change state. Without a place to add to, there's nothing to get wrong: show one `Page` for each page, and each one fetches itself.",
        mistake: "append_in_body",
        fix: `shown, set_shown = state(1)

div([Page(n, key=str(n)) for n in range(1, shown + 1)])
Button("Load more", on_click=lambda: set_shown(shown + 1))`,
      },
      {
        title: "Reading state just after setting it",
        text: "After `set_shown(shown + 1)`, the same handler reads the new `shown`. `focus(f\"{log}-{shown + 1}\")` on the next line would point one page too far. Work out the value first and use it for both.",
      },
      {
        title: "Showing Load more when there's nothing left",
        text: "Pressing a button that brings nothing looks broken. The server's answer says how many pages there are; hide the button on the last one and say the list has ended.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To Load more, or to Try again after an error" },
      { keys: ["Enter"], action: "Load the next page; the keyboard moves to it" },
    ],
    related: ["server-table", "api-list", "live-refresh"],
  },
  "profile-picture": {
    exportName: "Settings",
    server: true,
    intro:
      "A settings page where you pick a new profile picture, see it before it goes, and upload it with a progress bar. The browser turns away the wrong type or a file over 5 MB at once. The server checks again, and also looks inside the file to make sure it really is a picture. Once it's saved, a toast says so and the new picture shows everywhere you appear: the top bar, the settings card and your comments. Pick a file to try it, and use the controls under the preview to slow the upload or take the server down.",
    uses: [
      { label: "Uploads and progress", href: "/docs/uploads" },
      { label: "preview()", href: "/docs/uploads" },
      { label: "post and delete", href: "/docs/sending" },
      { label: "fetch", href: "/docs/fetching" },
      { label: "FilePicker", href: "/components/file-picker" },
      { label: "Toast", href: "/components/toast" },
      { label: "Skeleton", href: "/components/skeleton" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 800,
    keyLines: [
      {
        title: "Five names: the fifth is the progress",
        from: "upload, uploading, upload_error, answer, progress = post(",
        to: "remove, removing, remove_error = delete(",
        text: "`post` gives up to five names: the function that sends, whether it's out, the error, the server's answer, and the upload's progress from 0 to 100. A dict with a file in it goes as a form, the way a server expects a file, with no code to build one. `delete` removes the picture with nothing to send.",
      },
      {
        title: "When it's saved, everything changes at once",
        from: "def saved(answer):",
        to: "reload()",
        text: "After the upload, `reload()` asks the server for your profile again. Every `Picture` on the page reads `me[\"picture\"]`, so the top bar, the card and the comments all change together, to the picture the server kept. The saved picture looks just like the preview it replaces, so `saved` also opens a toast that says it went, and counts the saves so a second one starts a new toast.",
      },
      {
        title: "See it before it goes",
        from: "# What the big circle shows",
        to: "showing = preview(picked)",
        text: "`preview(picked)` gives an address the page can show the picked file at, without sending it anywhere. Only the big circle shows the preview; the rest of the page waits for the server, so it never shows a picture that wasn't saved.",
      },
      {
        title: "The browser checks first",
        from: "FilePicker(",
        to: "error=problem(upload_error)",
        text: "`accept` and `max_size` turn away a PDF or a 12 MB photo as it is picked, before anything is sent. `uploading` and `progress` turn the picker into a progress bar while the file goes, and the server's error shows under it.",
      },
      {
        title: "The server checks again",
        from: "def problem(error: str)",
        to: "return f\"The picture didn't upload",
        text: "The browser's check is a kindness, not a lock: anyone can send anything to the server. `server.py` answers 413 for a file over 5 MB and 415 for one that isn't a PNG, JPG or WebP inside, whatever its name says. `problem` turns those into sentences.",
      },
    ],
    variations: [
      {
        title: "Upload as soon as it's picked",
        text: "No Save button: picking a picture uploads it.",
        code: `def chosen(file):
    set_picked(file)
    if file:
        upload({"picture": file})

FilePicker(picked, on_change=chosen, accept=TYPES, max_size=LIMIT, uploading=uploading, progress=progress)`,
      },
      {
        title: "Let people stop an upload",
        text: "`upload.cancel()` stops the request still out: `uploading` goes back to `False` and the progress to 0, with no error.",
        code: `Button("Stop upload", on_click=lambda: upload.cancel(), variant="ghost", size="sm")
if uploading
else Button("Cancel", on_click=lambda: set_picked(None), variant="ghost", size="sm")
if picked
else None,`,
      },
      {
        title: "Without a progress bar",
        text: "For small files, three names are enough, and the picker shows a spinner while the file goes.",
        code: `upload, uploading, upload_error = post("/api/me/picture", then=saved)

FilePicker(picked, on_change=set_picked, accept=TYPES, max_size=LIMIT, uploading=uploading)`,
      },
    ],
    pitfalls: [
      {
        title: "Giving a file input a value",
        text: "Browsers let only the person choose a file input's files, so it takes no `value=`. Keep what they picked in state, and send that.",
        mistake: "file_value",
        fix: `picked, set_picked = state(None)

FilePicker(picked, on_change=set_picked, label="New picture", accept="image/png,image/jpeg,image/webp")`,
      },
      {
        title: "Asking for progress with three names",
        text: "The progress is the fifth name `post` gives, after the answer. With three, there's no `progress` to pass on.",
        mistake: "progress_three_names",
        fix: `upload, uploading, error, answer, progress = post("/api/me/picture")`,
      },
      {
        title: "Trusting the file's name",
        text: "A file's type comes from its name, so `notes.txt` renamed to `me.png` passes the browser's check. The server should look at the first bytes, as `server.py` does, and read no more than the limit before it says no.",
      },
      {
        title: "Showing the preview everywhere",
        text: "If the top bar showed the picked file, it would show a picture that may never be saved. Show the preview where the person is choosing, and the server's picture everywhere else.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To Choose a file, then Cancel and Save picture" },
      { keys: ["Enter"], action: "Open the file chooser, or press the focused button" },
    ],
    related: ["crud", "like-button", "remember-settings"],
  },
  "fastapi-types": {
    exportName: "StockRoom",
    server: true,
    files: ["api.py"],
    intro:
      "A stock room on a FastAPI backend, where nobody typed an address or guessed a field's name. `spidder api` read the server's own description of itself and wrote `api.py`: a type for each model, and a function for the address of each route. Search, show only what is low, or move the stock, and watch the requests under the preview. When the server renames a field, make `api.py` again and each place that still uses the old name is marked. New in 0.23.9.",
    uses: [
      { label: "A FastAPI backend", href: "/docs/fastapi" },
      { label: "fetch", href: "/docs/fetching" },
      { label: "post", href: "/docs/sending" },
      { label: "spidder check", href: "/docs/check" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Switch", href: "/components/switch" },
      { label: "Badge", href: "/components/badge" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "Import the addresses and the types by name",
        from: "from api import Movement",
        to: "from api import Movement",
        text: "`api.py` has a function for each route, named after the route's own function in `server.py`, and a type for each model. Your editor completes both. The server's third route, `get_product`, isn't used here, so nothing of it is in the built app.",
      },
      {
        title: "The address is a function call",
        from: "data, loading, error, reload = fetch(list_products_url",
        to: "products: list[Product] | None = data",
        text: "`fetch` is the one you know, and only the address comes from `api.py`. An option that is `None` is left out of it, so an empty search asks for `/api/products` and a search for `/api/products?search=mug`. **Keep the second line.** The server answers with JSON, which could hold anything, and this line says what it is. Without it, no field is ever marked.",
      },
      {
        title: "A row says what it takes",
        from: "def ProductRow(product: Product",
        to: "send, sending, error = post(",
        text: "The prop has the type too, so every `product[...]` in the row is checked, and an editor completes the fields. Each row sends to its own address, made from its product's `id`.",
      },
      {
        title: "What is sent has a type as well",
        from: "def move(by: int):",
        to: "send(movement)",
        text: "`Movement` is what the route takes. Giving the dict its type first is what lets a misspelled `by` be marked: a dict written straight into `send({...})` isn't checked.",
      },
      {
        title: "A field that may be None",
        from: "f\"Shelf {product['shelf']}",
        to: "f\"Shelf {product['shelf']}",
        text: "`supplier` is `None` by default on the server, and FastAPI sends it either way, so its type is `str | None` and `product['supplier']` is always there to read. When it is `None`, the row says there is no supplier yet.",
      },
    ],
    variations: [
      {
        title: "The server renames a field",
        text: "Say `in_stock` becomes `units_in_stock` in `server.py`. Make `api.py` again and check: all five uses are named, with the name to change them to. `spidder dev` and your editor say the same. Naming `server:app` runs the server's code, as uvicorn does.",
        lang: "bash",
        code: `$ spidder api server:app --out api.py
Wrote api.py: 3 addresses and 2 types.
$ spidder check
warning: app.py:43: \`Product\` has no field \`in_stock\`, did you mean \`units_in_stock\`?
warning: app.py:44: \`Product\` has no field \`in_stock\`, did you mean \`units_in_stock\`?
warning: app.py:55: \`Product\` has no field \`in_stock\`, did you mean \`units_in_stock\`?
...`,
      },
      {
        title: "Fail the build when api.py is old",
        text: "Let CI ask the server itself. `--check` writes nothing, and fails if `api.py` isn't what the server gives now. It imports the server, so run it where the server's own tests run. With a saved `openapi.json` in place of `server:app`, it would only say that `api.py` matches that file.",
        lang: "bash",
        code: `spidder api server:app --out api.py --check`,
      },
      {
        title: "A page for one product",
        text: "With a [Router](/docs/pages), a page's own `<id>` is text and the server's is a number, so write `int(id)`. For `/products/abc`, nothing is requested and `error` says that `abc` isn't a number.",
        code: `@component
def ProductPage(id: str):
    data, loading, error, reload = fetch(get_product_url(int(id)))
    product: Product | None = data
    return p(error or "Loading…") if product is None else p(f"{product['name']}, shelf {product['shelf']}")`,
      },
    ],
    pitfalls: [
      {
        title: "Importing the whole file",
        text: "spidder imports names, not whole modules, so that only what a page uses is in the app.",
        mistake: "import_api",
        fix: `from api import list_products_url

data, loading, error = fetch(list_products_url())`,
      },
      {
        title: "Leaving out the line with the type",
        text: "`for one in data` works, and `one[\"in_stok\"]` in it is never marked: spidder doesn't guess what a server sends. Write the type once, where the data arrives.",
        fix: `data, loading, error = fetch(list_products_url())
products: list[Product] | None = data`,
      },
      {
        title: "Changing api.py by hand",
        text: "The next `spidder api` writes the whole file again, and your change is gone. If a type is wrong or too loose, change the model or the response type in the server, and make the file again.",
      },
      {
        title: "Taking the types for a check",
        text: "They help you write the page, and check nothing while it runs. Anyone can send a request without your page, so the server still checks every one, as `move_stock` refuses to take more than there is.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the search, the switch, then each product's two buttons" },
      { keys: ["Space"], action: "Turn the switch, or press the focused button" },
    ],
    related: ["api-list", "crud", "dataframe-table"],
  },
  "ai-chat": {
    exportName: "Chat",
    server: true,
    intro:
      "A chat with an AI, where the answer appears while the server is still writing it. **Stop** ends it part-way and keeps what came. **Try again** asks for a new answer. Past chats are listed beside the conversation and are still there on the next visit. The preview's server isn't a real AI: it has answers for the three sample questions. Use the controls under the preview to take the server down half-way through an answer.",
    uses: [
      { label: "stream=", href: "/docs/streaming" },
      { label: "post", href: "/docs/sending" },
      { label: "saved_state()", href: "/cookbook/remember-settings" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "Button", href: "/components/button" },
      { label: "Dialog", href: "/components/dialog" },
    ],
    frameHeight: 620,
    keyLines: [
      {
        title: "An answer that grows",
        from: "# answer starts as",
        to: "then=lambda whole:",
        text: "With `stream=\"text\"`, `answer` starts as an empty string and gets longer each time a piece of text arrives, so the page shows it growing with no code of yours. `then=` runs once, with the whole answer, and that is when it joins the chat's messages.",
      },
      {
        title: "Every question sends the whole chat",
        from: "def send(text: str):",
        to: "focus(\"question\")",
        text: "A model remembers nothing between requests, so the app sends every message so far and the new question at the end. That is how \"And at night?\" can follow \"Why is the sky blue?\". The first question also starts the chat and names it.",
      },
      {
        title: "Stop keeps what came",
        from: "def stop():",
        to: "focus(\"question\")",
        text: "`ask.cancel()` ends the request, and `then=` doesn't run. What had arrived is still in `answer`, so it is kept as a message, marked as stopped. Ending the request also tells your server that nobody is reading any more.",
      },
      {
        title: "A question with no answer",
        from: "# The last question has no answer:",
        to: "unanswered =",
        text: "If the last message is yours and no answer is on its way, something went wrong: the connection dropped, you stopped it before the first word, or the page was reloaded part-way. All three are worked out from the messages, and all three show **Try again**.",
      },
      {
        title: "Following the answer down",
        from: "# flex-col-reverse starts this box",
        to: "div(",
        text: "The box has to follow the answer as it grows, but not pull you back down when you have scrolled up to read. `flex-col-reverse` on the scrolling box does both in CSS, with one child holding the messages in their usual order.",
      },
      {
        title: "Read out once",
        from: "# The answer being written. It is read out once",
        to: "aria_live=\"off\"",
        text: "`role=\"log\"` has a screen reader read out each new message. The answer being written is left out with `aria_live=\"off\"`, or it would be read again at every word. It is read when it is finished and joins the list.",
      },
    ],
    variations: [
      {
        title: "Connect a real model",
        text: "Only `write_answer` in `server.py` changes. Most AI providers have a Python library with a streaming call: send it the messages and yield the text of each piece. `provider` and its `stream` stand for yours here; its documentation has the real names. Keep the key in an environment variable on the server.",
        code: `import os

client = provider.Client(api_key=os.environ["AI_API_KEY"])

def write_answer(messages: list[Message]):
    for piece in client.stream(messages=[m.model_dump() for m in messages]):
        yield piece.text`,
      },
      {
        title: "Send only the last few messages",
        text: "Providers charge for everything you send, and a long chat is sent again with every question. Sending the last twenty messages puts a limit on that; the model forgets what came before them.",
        code: `ask({"messages": said[-20:]})`,
      },
      {
        title: "Keep chats only until the tab is closed",
        text: "On a shared computer, past chats may be something you don't want to leave behind. With `state` in place of `saved_state`, they go with the page.",
        code: `chats, set_chats = state([])`,
      },
    ],
    pitfalls: [
      {
        title: "Calling the AI provider from the page",
        text: "Everything in the app is sent to the browser, where anyone can read it, and that includes a key. Somebody who finds it can spend your money. The key stays on your server, and so should a limit on how many questions one person can ask.",
      },
      {
        title: "stream=True",
        text: "`stream=` says what the server sends, so it takes a name: `\"text\"` for plain text, `\"jsonl\"` for one JSON value on each line.",
        mistake: "stream_true",
        fix: `ask, asking, error, answer = post("/api/chat", stream="text")`,
      },
      {
        title: "Appending to the messages",
        text: "Changing the list in place doesn't tell the page about it. Make a new list and give it to the setter.",
        mistake: "append_message",
        fix: `def answered(whole: str):
    set_messages(messages + [{"role": "assistant", "content": whole}])`,
      },
      {
        title: "The answer arrives all at once",
        text: "If it streams on your machine but not once it is online, something between the server and the browser is saving it up. Proxies often do this, and nginx does by default: send the header `X-Accel-Buffering: no` with the answer, or turn `proxy_buffering` off for that address.",
      },
    ],
    keyboard: [
      { keys: ["Enter"], action: "Send the question" },
      { keys: ["Tab"], action: "From the question to Send, or to Stop while an answer is being written" },
      { keys: ["↑", "↓"], action: "Scroll the conversation, when it has the focus" },
    ],
    related: ["live-log", "remember-settings", "crud"],
  },
  "live-log": {
    exportName: "Log",
    server: true,
    intro:
      "Your server's log, with each line on the page as soon as it is written. The view follows the newest line until you press **Pause** or scroll up. Then it stays still, and a button counts what has come in since. Filter by level, search, and open a line for its details. Take the server down under the preview: the log says so, connects again by itself, and catches up on the lines it missed.",
    uses: [
      { label: "stream=\"jsonl\"", href: "/docs/streaming" },
      { label: "fetch", href: "/docs/fetching" },
      { label: "every()", href: "/docs/lifetime" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "@js", href: "/cookbook/copy-to-clipboard" },
      { label: "Button", href: "/components/button" },
      { label: "Icon", href: "/components/icon" },
    ],
    frameHeight: 590,
    keyLines: [
      {
        title: "An answer that never ends",
        from: "# The server never finishes answering:",
        to: "stream=\"jsonl\")",
        text: "`stream=\"jsonl\"` reads one JSON value from each line the server sends. `fresh` is a list that gains an item for each, and `connected` stays true while the answer is open. Here the server keeps it open and writes a line whenever something happens.",
      },
      {
        title: "Carry on from the last line",
        from: "def connect():",
        to: "set_after(newest)",
        text: "A new connection starts `fresh` again from empty, so the lines so far move to `kept` first. Changing `after` changes the address, and `fetch` asks again by itself: for the lines written after the last one here. This is why each line needs an `id` that only goes up, even after the server restarts.",
      },
      {
        title: "When the connection ends",
        from: "def tick():",
        to: "every(1, lambda: tick())",
        text: "Once a second, check whether the answer is still open. If it was lost, count three seconds and try again. If the server ended it in the usual way, as `server.py` does every five minutes, connect again at once.",
      },
      {
        title: "Pausing the view, not the log",
        from: "# While paused, the lines as they were then.",
        to: "waiting =",
        text: "**Pause** keeps a copy of the lines as they are and shows that. The log goes on behind it in `lines`, so nothing is lost, and the new lines are the ones after the last you can see.",
      },
      {
        title: "Scrolling up pauses too",
        from: "def scrolled(top: float):",
        to: "set_held(None)",
        text: "Someone who scrolls up wants to read, so the view holds still, and going back to the bottom lets it run again. The box is laid out from its bottom with `flex-col-reverse`, so its position is 0 at the newest line and negative above it.",
      },
      {
        title: "A limit on what is kept",
        from: "# How many lines to keep",
        to: "LIMIT = 500",
        text: "A log has no end, but a page's memory does. Each update keeps the newest 500 lines and lets the oldest go. The counts, the chart and the search cover those 500.",
      },
    ],
    variations: [
      {
        title: "Show your own app's log",
        text: "Python's `logging` can hand every line to the server's list. This handler goes in `server.py` in place of the made-up lines. Add it with `logging.getLogger().addHandler(ToPage())`.",
        code: `class ToPage(logging.Handler):
    def emit(self, record):
        LINES.append({
            "id": max(int(record.created * 1000), LINES[-1]["id"] + 1 if LINES else 0),
            "at": record.created,
            "time": datetime.fromtimestamp(record.created).strftime("%H:%M:%S.%f")[:12],
            "level": {"WARNING": "WARN", "ERROR": "ERROR", "CRITICAL": "ERROR"}.get(record.levelname, "INFO"),
            "service": record.name,
            "message": record.getMessage(),
            "details": {"file": f"{record.filename}:{record.lineno}"},
        })`,
      },
      {
        title: "Only send what is asked for",
        text: "On a busy server, filter before sending. Put the level in the address, and a click on a filter asks the server again. Start from empty when it changes: set `kept` to `[]` and `after` to `0` in the same handler.",
        code: `fresh, connected, error, reload = fetch(f"/api/logs?after={after}&level={level}", stream="jsonl")`,
      },
    ],
    pitfalls: [
      {
        title: "A log anyone can read",
        text: "Logs often hold names, addresses and tokens. Check who is asking on the server, in `/api/logs` itself: hiding the page from people who aren't signed in doesn't protect what it loads.",
      },
      {
        title: "Asking again every second",
        text: "Loading the newest lines on a timer and adding them to a list sends a request every second even when nothing happened, and the list changed in place never reaches the page.",
        mistake: "fetch_every_second",
        fix: `lines, connected, error = fetch("/api/logs", stream="jsonl")`,
      },
      {
        title: "stream=\"json\"",
        text: "One JSON list can't be read until its closing bracket arrives, which for a log is never. JSON Lines has one complete value on each line, so each can be used at once.",
        mistake: "stream_json",
        fix: `lines, connected, error = fetch("/api/logs", stream="jsonl")`,
      },
      {
        title: "Several server processes",
        text: "`LINES` lives in one process's memory. With more than one worker, each has its own list and its own ids, and a page that connects again may reach another one. Keep the lines somewhere they share, such as a database table or Redis.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Through Pause, the filters, the search and the lines" },
      { keys: ["Enter"], action: "Open or close the line in focus, or press the button" },
      { keys: ["↑", "↓"], action: "Scroll the lines, when the box has the focus" },
    ],
    related: ["ai-chat", "live-refresh", "copy-to-clipboard"],
  },
};
