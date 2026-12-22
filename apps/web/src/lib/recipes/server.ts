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
  "crud": {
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
};
