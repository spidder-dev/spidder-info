/** The written-up recipes of "Everyday UI", by id: what each adds to its line in src/lib/cookbook.ts. */
import type { RecipeReady } from "@/lib/cookbook";

export const ui: Record<string, RecipeReady> = {
  "undo-delete": {
    exportName: "Files",
    intro:
      "A folder of shared files where **Delete** takes a row away at once, with no \"Are you sure?\" first. A bar at the bottom says what went and offers **Undo** for five seconds; Undo puts the file back exactly where it was. After five seconds, or when you dismiss the bar, the delete is final. Delete a second file while the bar is up and the first one is made final there and then, and the new one gets five seconds of its own.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "after()", href: "/docs/lifetime" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "Callbacks", href: "/docs/callbacks" },
      { label: "Button", href: "/components/button" },
      { label: "Avatar", href: "/components/avatar" },
    ],
    frameHeight: 520,
    keyLines: [
      {
        title: "Remember what went, and where",
        from: "# The file waiting to be gone for good",
        to: "pending, set_pending = state(None)",
        text: "Undo needs two things: the file, and its place in the list. Keep both in one state. While `pending` holds something, the bar is up; when it goes back to `None`, the delete is final and there is nothing left to undo.",
      },
      {
        title: "Delete is instant, because it can be taken back",
        from: "def delete(file: dict):",
        to: "set_files(rest)",
        text: "The row leaves the list straight away, so the app feels quick and nobody has to answer a dialog. A file already waiting is counted as gone first: one Undo at a time is all a person can keep track of.",
      },
      {
        title: "Undo puts it back where it was",
        from: "def undo():",
        to: "focus(f\"delete-{file['id']}\")",
        text: "Slicing the list around `place` puts the file back in its old position, not at the end. `file` and `place` are read before `set_pending(None)`, because in a handler a state's name gives its newest value: after that line, `pending` is `None`.",
      },
      {
        title: "The timer belongs to the bar",
        from: "def UndoBar(",
        to: "after(UNDO_SECONDS, lambda: on_done())",
        text: "`after` runs once, five seconds after its component appears, unless the component leaves first. So the bar owns the clock: Undo or Dismiss removes the bar, and its timer goes with it. There is no timer to cancel by hand, and none left over to fire late.",
      },
      {
        title: "A key gives each delete its own five seconds",
        from: "# Keyed by the file",
        to: "for file in ([waiting] if waiting else [])",
        text: "With a plain `UndoBar(...) if waiting else None`, deleting a second file would change the bar's text but keep the same bar, and the same timer, already part way through. A list of at most one bar, keyed by the file, makes a new file a new bar: the old one leaves with its timer, and the new one starts from five.",
      },
    ],
    variations: [
      {
        title: "Tell the server when it's final",
        text: "Send the `delete` when the five seconds are up, not when the row goes: Undo then needs no request at all. The address is read when `remove()` is called, so it names the file that is waiting at that moment. A request still out ignores another call, so if people delete many files in quick succession, send the ids in one request instead.",
        code: `# In Files, under the state (import delete from spidder, and rename the handler):
remove, removing, remove_error = delete(f"/api/files/{pending['file']['id']}" if pending else "/api/files")

def trash(file: dict):
    if pending:
        remove()        # the file before this one is final now
        set_gone(gone + 1)
    ...

def done():
    remove()
    set_gone(gone + 1)
    set_pending(None)`,
      },
      {
        title: "More time while the pointer is on the bar",
        text: "spidder.ui's `Toast` stops its clock while the pointer is over it or focus is inside it. To do the same here, count down in tenths with `every` and skip the count while either is true.",
        code: `left, set_left = state(UNDO_SECONDS * 10)
held, set_held = state(False)
every(0.1, lambda: (on_done() if left <= 1 else set_left(left - 1)) if not held else None)

return div(
    role="status",
    on_mouseenter=lambda: set_held(True),
    on_mouseleave=lambda: set_held(False),
    ...
)`,
      },
    ],
    pitfalls: [
      {
        title: "Calling the callback instead of handing it over",
        text: "`on_done()` runs the callback while the bar is being built, not five seconds later, so it is refused. Give `after` the callback itself, or a lambda that calls it.",
        mistake: "after_callback",
        fix: `after(UNDO_SECONDS, on_done)`,
      },
      {
        title: "Starting the timer in the handler",
        text: "`after` and `every` go on a line of a component's body, never in a handler: a timer belongs to a component, and stops when it leaves. To start one from a click, show a component that holds it, as `UndoBar` does here.",
      },
      {
        title: "Reading state after setting it",
        text: "In a handler, `pending` is the newest value, so the line after `set_pending(None)` sees `None`, and `pending[\"file\"]` fails. Take what you need into names of your own first.",
      },
      {
        title: "Asking first and offering Undo too",
        text: "A confirmation dialog teaches people to press OK without reading. Undo is the better safety net for something people do often. Keep the dialog for what Undo can't bring back, such as deleting a whole workspace.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To a file's Delete button, and on to Undo when the bar is up" },
      { keys: ["Enter"], action: "Delete the focused file, or press Undo" },
    ],
    related: ["crud", "bulk-actions", "unsaved-changes"],
  },
  "unsaved-changes": {
    exportName: "Settings",
    intro:
      "Workspace settings that are saved together, as most settings pages are. Change anything and a bar comes up from the bottom, saying how many changes are waiting, with **Discard** to go back and **Save changes** to keep them. Change a field back by hand, or flip a switch twice, and the bar goes away on its own, because nothing differs any more. Escape discards too.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Forms", href: "/docs/forms" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Select", href: "/components/select" },
      { label: "RadioGroup", href: "/components/radio-group" },
      { label: "Switch", href: "/components/switch" },
      { label: "Toast", href: "/components/toast" },
    ],
    frameHeight: 820,
    keyLines: [
      {
        title: "Two copies: what was saved, and the draft",
        from: "# What the server has",
        to: "draft, set_draft = state(SAVED)",
        text: "The form never touches `saved`. Every field reads from `draft` and writes to it, so going back is one line, and what was saved is always there to compare with.",
      },
      {
        title: "One change makes a new draft",
        from: "def change(key: str, value):",
        to: "set_draft({**draft, key: value})",
        text: "`{**draft, key: value}` is a new dict: the old draft with one key replaced. A state is never changed in place, so the page hears about the new one. Every field shares this one handler, each naming its key.",
      },
      {
        title: "The bar is worked out, not switched on",
        from: "# Worked out again whenever either dict changes",
        to: "changes = len(",
        text: "`changes` counts the keys whose values differ, and spidder works it out again whenever `draft` or `saved` changes. A `dirty` flag set by each field would stay on when someone types a name and then types the old one back; a comparison can't get that wrong.",
      },
      {
        title: "Save and Discard are one line each",
        from: "def save():",
        to: "focus(\"workspace-name\")",
        text: "Saving makes the draft the new saved copy, so they are equal and the bar leaves. Discarding makes the draft the saved copy again. After Discard, focus goes to the first field, since the button that was pressed has just gone with the bar.",
      },
      {
        title: "The bar only exists while there is something to save",
        from: "# The bar: only while something differs",
        to: "\"transition duration-200 starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none\",",
        text: "The bar sits inside the form, so **Save changes** is a submit button and Enter in a text field saves too. It is a `region` named \"Unsaved changes\", so screen reader users can jump to it from anywhere on the page.",
      },
    ],
    variations: [
      {
        title: "Save to your server",
        text: "Send the draft with `put`, and make the server's answer the saved copy: it may have tidied what it was sent. The button shows a spinner while the request is out, and the bar stays up if it fails.",
        code: `# Import put from spidder. In Settings:
def stored(answer: dict):
    set_saved(answer)
    set_toast(True)

send, saving, save_error = put("/api/settings", then=stored)

def save():
    if changes and not name_error:
        send(draft)

# In the bar:
Button("Save changes", type="submit", variant="secondary", size="sm", loading=saving),`,
      },
      {
        title: "Mark each field that changed",
        text: "The same comparison, one key at a time, gives each field a hint of its own.",
        code: `def edited(key: str) -> str:
    return f"Was {saved[key]}" if draft[key] != saved[key] else ""

Select(draft["timezone"], TIMEZONES, on_change=lambda zone: change("timezone", zone),
       label="Time zone")
p(edited("timezone"), className="text-xs text-amber-700")`,
      },
    ],
    pitfalls: [
      {
        title: "Changing the draft in place",
        text: "`draft[key] = value` would change the very dict the page is showing, and `saved` too if they are the same dict, as they are at the start. The compiler refuses it. Make a new dict with `{**draft, key: value}`.",
        mistake: "change_in_place",
        fix: `def change(key: str, value):
    set_draft({**draft, key: value})`,
      },
      {
        title: "Discarding to the first version",
        text: "`set_draft(SAVED)` looks right until someone saves once: then Discard goes back to the settings from before that save. Discard to `saved`, the state, not the constant it started from.",
      },
      {
        title: "Expecting the draft to survive a reload",
        text: "The draft lives in the page. Reloading, or closing the tab, loses it without a word. If the form is long, keep the draft in the browser's storage as it changes; see Remember settings across visits.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Through the fields, then to Discard and Save changes" },
      { keys: ["Enter"], action: "Save, from a text field" },
      { keys: ["Escape"], action: "Discard the changes" },
      { keys: ["Space"], action: "Flip the focused switch" },
    ],
    related: ["signup-form", "remember-settings", "undo-delete"],
  },
  "bulk-actions": {
    exportName: "Inbox",
    intro:
      "A support inbox where each ticket has a checkbox. Pick one and the header turns into a bar of actions: **Close**, **Assign to me**, or **Delete**, which asks first and says how many will go. **Select all** in the table's header picks every ticket, and shows a dash when only some are picked. After an action the selection clears, so the next one starts fresh, and a toast says what was done to how many.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Events", href: "/docs/events" },
      { label: "Accessibility", href: "/docs/accessibility" },
      { label: "Dialog", href: "/components/dialog" },
      { label: "Toast", href: "/components/toast" },
      { label: "Badge", href: "/components/badge" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 600,
    keyLines: [
      {
        title: "The selection is a set of ids",
        from: "# The ids of the picked tickets",
        to: "selected, set_selected = state(set())",
        text: "Keep the ids, not the tickets. When a ticket changes (closed, or assigned to you), it is a new dict, but its id is the same, so it stays picked. A set makes \"is it picked?\" one `in`, and picking twice changes nothing.",
      },
      {
        title: "Select all has three states, worked out",
        from: "count = len(selected)",
        to: "all_state = ",
        text: "Nothing picked, everything picked, or some: `all_state` is worked out from the set each time it changes, so the header can never disagree with the rows. The set of every id compares with `==`, as in Python.",
      },
      {
        title: "Picking makes a new set",
        from: "def pick(id: int, on: bool):",
        to: "set_selected(set() if all_state",
        text: "`selected | {id}` adds and `selected - {id}` takes away, each giving a new set for the setter. A row's checkbox gives `on_change` whether it is now checked, which says which of the two to do. Select all clears when everything is already picked, and otherwise picks the lot, as mail apps do.",
      },
      {
        title: "One action, every picked row",
        from: "def update(changes: dict, said: str):",
        to: "set_done({\"n\": done[\"n\"] + 1, \"text\": text})",
        text: "`{**ticket, **changes}` is the ticket with the changes laid over it. Every action in the bar is one call: `update({\"status\": \"Closed\"}, \"closed\")` or `update({\"owner\": ME}, \"assigned to you\")`. Clearing the selection afterwards stops a second click acting on the same rows. The toast's words are made first, from `picked_words`, because a state read after its setter in the same handler already has the new value: after `set_selected(set())` the count would be 0.",
      },
      {
        title: "A half-checked checkbox",
        from: "def SelectAll(",
        to: "aria_checked=checked,",
        text: "An `input` can't show the dash without JavaScript, since `indeterminate` is a property, not an attribute. A button with `role=\"checkbox\"` and `aria-checked` of `\"true\"`, `\"false\"` or `\"mixed\"` is a real checkbox to a screen reader, half-checked included.",
      },
      {
        title: "A toast that starts again on every action",
        from: "# The rows change where they are",
        to: "for note in ([done] if done[\"text\"] else [])",
        text: "`done` holds the toast's words and `n`, a count of the actions so far. `key=` only takes on a list's rows, so the toast sits in a list of one, keyed by `n`: each action makes a new toast with its own five seconds, rather than changing the words of one that is about to go.",
      },
      {
        title: "Ask before deleting many",
        from: "Dialog(",
        to: "if confirming",
        text: "Closing and assigning are easy to take back; deleting six tickets with their replies isn't. The dialog's title counts what will go, so a stray Select all is caught before it does damage.",
      },
    ],
    variations: [
      {
        title: "Filter, and select what's shown",
        text: "With a filter, Select all should mean all you can see. When the filter changes, keep only the picked ids that are still on screen, so an action never reaches rows nobody is looking at.",
        code: `status, set_status = state("All")
shown = [t for t in tickets if status == "All" or t["status"] == status]
everything = {t["id"] for t in shown}

def show(new: str):
    set_status(new)
    set_selected({id for id in selected if id in {
        t["id"] for t in tickets if new == "All" or t["status"] == new
    }})`,
      },
      {
        title: "One request for the lot",
        text: "Send the ids in one request rather than one per ticket. A set isn't JSON, so send a sorted list.",
        code: `close, closing, close_error = post("/api/tickets/close", then=lambda answer: set_selected(set()))

Button("Close", on_click=lambda: close({"ids": sorted(selected)}), loading=closing, ...)`,
      },
    ],
    pitfalls: [
      {
        title: "Adding to the set you have",
        text: "`selected.add(id)` changes the set the page is showing, so nothing would know to update. The compiler refuses it and says to build a new value and pass it to the setter; `selected | {id}` is that value in one step.",
        mistake: "select_in_place",
        fix: `set_selected(selected | {id} if on else selected - {id})`,
      },
      {
        title: "Setting indeterminate on an input",
        text: "`indeterminate` is a property a script sets, not an attribute in the HTML, so the compiler doesn't know it. Build the header box as a button with `role=\"checkbox\"` and `aria-checked=\"mixed\"`, as this recipe does.",
        mistake: "indeterminate",
        fix: `button(role="checkbox", aria_checked="mixed", aria_label="Select all tickets", on_click=toggle_all, ...)`,
      },
      {
        title: "Keeping the picked tickets themselves",
        text: "A list of picked dicts goes stale the moment a ticket changes: the closed ticket is a new dict, and `ticket in picked` turns false. Ids don't change.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To Select all, then each ticket's checkbox; the actions come first once something is picked" },
      { keys: ["Space"], action: "Pick or unpick the focused ticket" },
      { keys: ["Escape"], action: "Close the delete dialog without deleting" },
    ],
    related: ["undo-delete", "crud", "server-table"],
  },
  "session-timeout": {
    exportName: "App",
    intro:
      "A payroll screen that signs you out after a spell with no clicks or key presses, as banking and admin apps do. A minute before it does, a dialog asks **Still there?** and counts down. **Stay signed in** starts the clock again; **Sign out** goes now. Clicking around the page counts as activity, until the warning is up: from then on, only an answer to it does. Here the session lasts 90 seconds, so the warning comes after 30 seconds of leaving the preview alone.",
    uses: [
      { label: "every()", href: "/docs/lifetime" },
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Conditionals", href: "/docs/conditionals" },
      { label: "Callbacks", href: "/docs/callbacks" },
      { label: "Dialog", href: "/components/dialog" },
      { label: "Button", href: "/components/button" },
      { label: "Badge", href: "/components/badge" },
    ],
    frameHeight: 600,
    keyLines: [
      {
        title: "Two numbers decide everything",
        from: "# Seconds without activity",
        to: "WARN = 60",
        text: "How long a session lasts without activity, and how long before the end to warn. A minute is enough time to notice the dialog and answer it, even from another window.",
      },
      {
        title: "The clock lives in the signed-in part",
        from: "def Session(",
        to: "every(1, lambda: tick())",
        text: "`every` belongs to the component it is in, and stops when that component leaves. `Session` is only on the page while you are signed in, so after signing out there is no clock still running, and signing in again mounts a new `Session` with a full 90 seconds. `warning` is worked out from `left`, so the dialog appears and goes by itself.",
      },
      {
        title: "Activity counts, until the warning is up",
        from: "def active():",
        to: "set_left(SESSION)",
        text: "A click or a key anywhere in the app bubbles up to `on_click` and `on_keydown` on its outermost element, and starts the clock again. Once the warning shows, that stops: someone tabbing through the dialog hasn't said they want to stay, and a stray click shouldn't quietly keep a payroll session open.",
      },
      {
        title: "Answering the question",
        from: "Dialog(",
        to: "if warning",
        text: "The countdown is in the dialog's description, which screen readers read when it opens. **Stay signed in**, Escape and a click outside all mean the same thing, so they all start the clock again. **Sign out** leaves at once.",
      },
      {
        title: "Two ways to leave, two messages",
        from: "def App():",
        to: "Session(on_sign_out=sign_out, on_time_out=time_out)",
        text: "Signing out yourself and being signed out are different events, and say different things. `Session` reports which through two callbacks; `App` decides what the page shows after it.",
      },
    ],
    variations: [
      {
        title: "Count real time, not ticks",
        text: "Browsers slow timers down in a tab in the background, and a laptop that sleeps stops them. Counting ticks would then give more time than the session has. Remember when the last activity was, and compare it with the time now at each tick.",
        code: `import time

last, set_last = state(time.time())
now, set_now = state(time.time())
left = max(0, SESSION - int(now - last))
warning = left <= WARN

def tick():
    set_now(time.time())
    if time.time() - last >= SESSION:
        on_time_out()

every(1, lambda: tick())

# Wherever the clock started again, write set_last(time.time()).`,
      },
    ],
    pitfalls: [
      {
        title: "Calling tick instead of handing it over",
        text: "`tick()` runs the function once, while the component is being built, so it is refused. Give `every` the function's name, and it calls it each second.",
        mistake: "every_def",
        fix: `every(1, tick)`,
      },
      {
        title: "Keeping the clock in the top component",
        text: "In `App`, the timer would go on ticking after sign-out, and calling `on_time_out` on a page that is already signed out. Put it in the component that exists only while there is a session.",
      },
      {
        title: "Trusting the page to end the session",
        text: "This is a courtesy to the user, not security. The server must expire the session itself, and refuse requests after it, whatever the page shows: a page can be left open, or have its scripts paused, by anyone.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Between Sign out and Stay signed in, inside the dialog" },
      { keys: ["Enter"], action: "Press the focused button" },
      { keys: ["Escape"], action: "Stay signed in" },
    ],
    related: ["login-gate", "login-form", "live-refresh"],
  },
  "live-refresh": {
    exportName: "Status",
    server: true,
    intro:
      "A status page that loads itself again every 30 seconds. The footer says when it last updated and when the next load is due; **Pause** holds the page still, and **Refresh** loads now and starts the count again. If a refresh fails, what was on screen stays, with a note saying it will try again. The stand-in server slows the email service down for a couple of loads in every six, so leave the preview open a while, or use the controls under it to take the server down.",
    uses: [
      { label: "every()", href: "/docs/lifetime" },
      { label: "fetch", href: "/docs/fetching" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "state", href: "/docs/state" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Badge", href: "/components/badge" },
      { label: "Skeleton", href: "/components/skeleton" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 600,
    keyLines: [
      {
        title: "One clock, counting seconds",
        from: "# Seconds since the last load started",
        to: "since, set_since = state(0)",
        text: "`since` is the only clock. The footer reads it for \"Updated 12s ago\" and \"Next in 18s\", and the timer reads it to know when to load. A count kept by the page's own timer is also one the tests can move forward with `wait()`.",
      },
      {
        title: "Each tick: count, or load",
        from: "def refresh():",
        to: "every(1, lambda: tick())",
        text: "`every(1, ...)` runs once a second for as long as the page is open. When 30 seconds have passed and nothing is paused, it loads again; otherwise it counts. **Refresh** calls the same `refresh`, so a load by hand pushes the next automatic one back by a full 30 seconds instead of firing a second later.",
      },
      {
        title: "Pause stops the loads, not the clock",
        from: "elif paused:",
        to: "note = [f\"Updated {ago(since)}\", f\"Next",
        text: "While paused, `since` keeps counting, so the footer goes on telling the truth about how old the figures are. Resume, and if more than 30 seconds have passed, the next tick loads at once. A pause button is more than a nicety: WCAG asks that anything updating on its own can be paused.",
      },
      {
        title: "Quiet for screen readers",
        from: "# Read out when the headline changes",
        to: "aria_live=\"polite\"",
        text: "The footer changes every second, so it is not a live region: a screen reader would talk over everything. The headline is, and it only changes when a service does, which is the news worth hearing.",
      },
    ],
    variations: [
      {
        title: "Check more often during an outage",
        text: "When something is down, people watch the page for it coming back. Load every 10 seconds while any service is affected, and every 30 otherwise.",
        code: `def tick():
    if not paused and since + 1 >= (10 if down else EVERY):
        refresh()
    else:
        set_since(since + 1)`,
      },
      {
        title: "Skip loads while the tab is hidden",
        text: "Nobody reads a page in a background tab, so its loads are wasted, for the user's battery and for your server. A one-line JavaScript function, through `@js`, says whether the page is on screen; the next tick after the tab comes back loads at once.",
        code: `# visible.js, beside app.py:
#   export function pageVisible() { return document.visibilityState === "visible"; }

@js("./visible.js", name="pageVisible")
def page_visible() -> bool: ...

def tick():
    if not paused and page_visible() and since + 1 >= EVERY:
        refresh()
    else:
        set_since(since + 1)`,
      },
    ],
    pitfalls: [
      {
        title: "Calling reload instead of handing it over",
        text: "`reload()` fetches once, while the component is being built, so it is refused. Give `every` the function itself, or, as here, one of yours that decides whether to fetch.",
        mistake: "every_reload",
        fix: `every(30, reload)`,
      },
      {
        title: "Starting and stopping the timer with an if",
        text: "`if not paused: every(...)` reads well, but a timer can't come and go with a condition in the body, and the compiler refuses it. Keep one timer running, and let it decide at each tick, as `tick` does here. A timer that should truly stop belongs to a component that leaves the page.",
      },
      {
        title: "Loading more often than the data changes",
        text: "Every open tab loads every 30 seconds. A thousand people with the page open is 33 requests a second to your server for figures that may change once a minute. Pick the slowest interval people won't notice, and let the server cache the answer.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To Pause, then Refresh" },
      { keys: ["Enter"], action: "Press the focused button" },
    ],
    related: ["api-list", "session-timeout", "load-more"],
  },
  "cart-totals": {
    exportName: "Cart",
    intro:
      "A cart whose totals always add up. Change a quantity, remove an item or apply a code (**WELCOME10** takes 10% off, **FREESHIP** drops the shipping) and the subtotal, discount, shipping and total are all worked out again from the items. Every amount is kept in whole cents and only turned into dollars for display, so no sum ever comes out a cent wrong.",
    uses: [
      { label: "Computed values", href: "/docs/computed" },
      { label: "state", href: "/docs/state" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Callbacks", href: "/docs/callbacks" },
      { label: "Forms", href: "/docs/forms" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Badge", href: "/components/badge" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "Money in whole cents",
        from: "# Prices are whole cents",
        to: "return f\"{sign}${abs(cents) / 100:,.2f}\"",
        text: "A price of $18.00 is stored as `1800`. Ints add and multiply exactly, where floats don't: `0.1 + 0.2` is `0.30000000000000004`, and a cart that adds such numbers up shows a total a cent off sooner or later. `money()` is the one place cents become dollars, with a comma for the thousands and a real minus sign for a discount.",
      },
      {
        title: "Every total from the items",
        from: "# Every amount in cents",
        to: "total = subtotal - discount + shipping",
        text: "Nothing here is stored: the count, subtotal, discount, shipping and total are worked out from `items` and `code` on every change. There is no total to forget to update when an item is removed. `//` keeps the discount in whole cents, rounded down, so 10% off never takes off more than 10%.",
      },
      {
        title: "A changed copy of one item",
        from: "def set_quantity(",
        to: "set_items([{**item, \"quantity\": quantity}",
        text: "The new list has a copy of the changed item and the same dicts for the rest. Changing `item[\"quantity\"]` itself is refused: spidder only sees a change when it gets a new value.",
      },
      {
        title: "A code is checked, then applied",
        from: "def apply():",
        to: "set_code_error(\"That code isn't valid.",
        text: "What's typed and the code that's applied are separate states. Only a code that exists becomes `code`, so the totals never see a half-typed one, and the field empties once it's applied. In a real shop, the server checks the code again at checkout.",
      },
      {
        title: "The total is read out",
        from: "span(money(total), aria_live=\"polite\"",
        to: "span(money(total), aria_live=\"polite\"",
        text: "Someone pressing **One more** on a screen reader hears the new total, without having to go looking for it.",
      },
    ],
    variations: [
      {
        title: "Show prices in euros",
        text: "Only `money()` knows how an amount is written, so a shop in Germany changes that one function: a point for the thousands, a comma for the cents and the sign after the number.",
        code: `def euros(cents: int) -> str:
    """1.234,50 €: a point for the thousands, a comma for the cents."""
    whole = f"{abs(cents) / 100:,.2f}".replace(",", " ").replace(".", ",").replace(" ", ".")
    return f"{'−' if cents < 0 else ''}{whole} €"`,
      },
      {
        title: "Let people type a quantity",
        text: "For a cart that sells by the dozen, a field beats a dozen clicks. Anything that isn't a number keeps the quantity it had, and a number is held between 1 and the most allowed.",
        code: `def typed_quantity(text: str, before: int) -> int:
    return max(1, min(MAX_EACH, int(text))) if text.isdigit() else before

TextField(str(item["quantity"]), type="number", label=f"Quantity of {item['name']}",
          on_input=lambda text: on_quantity(typed_quantity(text, item["quantity"])))`,
      },
    ],
    pitfalls: [
      {
        title: "Changing the item in place",
        text: "`item[\"quantity\"] += 1` and then `set_items(items)` hands back the same list, so nothing would update, and the compiler stops it. Build a new list with a copy of the item.",
        mistake: "quantity_in_place",
        fix: `set_items([{**item, "quantity": quantity} if item["id"] == id else item for item in items])`,
      },
      {
        title: "Prices as floats",
        text: "`19.99 * 3` is `59.97000000000001`. Round each line and the total can drift a cent from the sum of the lines; don't, and odd digits show up. Keep cents as ints all the way through, and format only at the end.",
      },
      {
        title: "Trusting the browser's total",
        text: "Anything the page works out, the person using it can change. The cart's total is for showing; the server works out the price again from the item ids, the quantities and the code before taking any money.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Through each item's One fewer, One more and Remove, then the code field" },
      { keys: ["Enter"], action: "Press the focused button, or apply the typed code" },
    ],
    related: ["shared-cart", "add-remove-rows", "booking-dates"],
  },
  "booking-dates": {
    exportName: "Booking",
    intro:
      "Two date pickers for a stay at a cabin. Check-out can only be picked between 2 and 14 nights after check-in, and moving check-in past check-out takes check-out along, keeping the stay as long as it was. A stay that runs over a night someone else has booked can't be reserved, and the price is worked out night by night, with Friday and Saturday nights costing more. The dates start a week from today, so the preview is always in the future.",
    uses: [
      { label: "DatePicker", href: "/components/date-picker" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "state", href: "/docs/state" },
      { label: "Conditionals", href: "/docs/conditionals" },
      { label: "Alert", href: "/components/alert" },
      { label: "Button", href: "/components/button" },
      { label: "Accessibility", href: "/docs/accessibility" },
    ],
    frameHeight: 720,
    keyLines: [
      {
        title: "Dates as ISO strings",
        from: "# Days travel as ISO strings",
        to: "return (date.fromisoformat(end) - date.fromisoformat(start)).days",
        text: "`DatePicker` gives and takes days as strings like `\"2027-01-08\"`, so the state holds them that way too. They sort and compare correctly as plain strings, and the two helpers turn them into `date`s only to add days or count the nights between two of them, which takes care of month ends, year ends and leap years.",
      },
      {
        title: "The stay, night by night",
        from: "# The stay, night by night",
        to: "total = (nights - weekends) * WEEKNIGHT",
        text: "`stay` lists each night by the day it starts. From it come the number of weekend nights, any night already taken, and the price. None of it is stored, so it is never out of step with the two dates.",
      },
      {
        title: "Check-out's range follows check-in",
        from: "# Check-out's range follows check-in",
        to: "min=plus(check_in, MIN_NIGHTS), max=plus(check_in, MAX_NIGHTS)",
        text: "`min` and `max` grey out the days that would make a stay too short or too long, so they can't be picked at all, by mouse or keyboard. Better than letting someone pick a day and then telling them it was wrong.",
      },
      {
        title: "Moving check-in moves check-out",
        from: "def pick_check_in(day: str):",
        to: "set_moved(\"\")",
        text: "If the new check-in leaves a stay of the wrong length, or check-out before it, check-out moves too, keeping as many nights as before. A note under the pickers says so, through `aria_live`, so a screen reader user hears it too: a date changing without a word would be a surprise.",
      },
      {
        title: "A booked night stops the booking",
        from: "Alert(f\"The {short(clash[0])} night",
        to: "Button(\"Reserve\"",
        text: "The picker can't grey out single days, so a taken night is caught after picking: the price gives way to an error naming the night, read out at once, and **Reserve** is disabled until the dates go around it.",
      },
    ],
    variations: [
      {
        title: "Load the booked nights",
        text: "Here the taken nights are made up from today's date. In a real app they come from the server, as a list of ISO days, and the page works the same way with whatever it gets.",
        code: `nights_taken, loading, error, reload = fetch("/api/cabins/fernhill/taken")
taken = nights_taken if nights_taken else []`,
      },
      {
        title: "Always keep the length of the stay",
        text: "Some sites treat a stay as a block: move check-in and check-out always moves with it, whatever the new dates.",
        code: `def pick_check_in(day: str):
    set_check_in(day)
    set_check_out(plus(day, nights))`,
      },
    ],
    pitfalls: [
      {
        title: "Returning early until both dates are picked",
        text: "`if not check_out: return ...` reads naturally, but a component returns its view once, at the end, and the compiler says so. Choose inside the view with `... if check_out else ...`, as the price and the error do here.",
        mistake: "early_return",
        fix: `return p(f"{nights} nights") if check_out else p("Pick a check-out date.")`,
      },
      {
        title: "Putting date objects in state",
        text: "`state(date.today())` compiles, but `DatePicker` expects an ISO string and won't show the day. Keep strings in state, and make a `date` only where you add days or count them.",
      },
      {
        title: "Counting days instead of nights",
        text: "Check-in on the 8th and out on the 11th is three nights, not four days. Count the nights between the two dates, and name each night by the day it starts, or the weekend price lands on the wrong night.",
      },
      {
        title: "Trusting the page with what's free",
        text: "Two people can pick the same nights at the same moment. The server checks the dates again when the booking is made, and the page shows its answer.",
      },
    ],
    keyboard: [
      { keys: ["Enter"], action: "Open a date picker, or pick the focused day" },
      { keys: ["←", "→"], action: "A day back or forward in the calendar" },
      { keys: ["↑", "↓"], action: "A week back or forward" },
      { keys: ["Page Up", "Page Down"], action: "A month back or forward" },
      { keys: ["Escape"], action: "Close the calendar" },
    ],
    related: ["cart-totals", "dependent-dropdowns", "wizard"],
  },
  "long-list": {
    exportName: "Directory",
    intro:
      "Five thousand people with a search. `VirtualList` builds only the rows on screen, seventeen of them, and moves them as the list scrolls, so the list shows at once and a search answers at once, even on a phone. Each row says where it is in the whole list, so a screen reader hears \"37 of 5,000\". Scroll it, or click into it and press End: the rows you see are the only ones ever built.",
    uses: [
      { label: "VirtualList", href: "/components/virtual-list" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Avatar", href: "/components/avatar" },
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
    ],
    frameHeight: 620,
    keyLines: [
      {
        title: "Five thousand people, made once",
        from: "PEOPLE = [",
        to: "for i in range(5000)",
        text: "Fifty first names and a hundred last names make 5,000 people, each with an `id`. The list is made once, when the module loads. In an app of yours it comes from a file or a `fetch`.",
      },
      {
        title: "The search works out a new list",
        from: "wanted = query.strip().lower()",
        to: "found = [person for person in PEOPLE",
        text: "As in [Search as you type](/cookbook/search-as-you-type), `found` is computed from `query`. Over 5,000 people that is quick: the slow part of a long list is building its rows, and `VirtualList` builds only those in view.",
      },
      {
        title: "Only the rows in view are built",
        from: "VirtualList(",
        to: "className=\"mt-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900\",",
        text: "`VirtualList` takes the items and a `row` lambda that gives the elements for one. It builds the rows that fit in `height`, and a few more above and below, and builds the next ones as the list scrolls. `row_height` is every row's height, which is how it knows where each row is without building it. `id_field` keeps a row with its person when the list changes around it, and `label` names the list for screen readers.",
      },
      {
        title: "Every row the same height",
        from: "def Person(person: dict):",
        to: "className=\"flex h-full items-center gap-3 px-3\",",
        text: "A row has `row_height` pixels and no more, so its text is `truncate`d rather than wrapped onto a second line. `h-full` fills the row, so the avatar and names sit in its middle.",
      },
      {
        title: "A count that is read out",
        from: "# Read out when it changes",
        to: "aria_live=\"polite\",",
        text: "`aria_live=\"polite\"` makes screen readers read the count when it changes, so someone typing hears how many are left without leaving the box.",
      },
    ],
    variations: [
      {
        title: "People from the server",
        text: "`fetch` gives `None` until the list arrives, so `people or []` is an empty list until then. `AsyncView` shows dots while it loads and the error with **Try again** if it fails.",
        code: `people, loading, error, reload = fetch("/api/people")
found = [person for person in people or [] if wanted in person["name"].lower() or wanted in person["role"].lower()]

AsyncView(
    loading and people is None,
    error,
    VirtualList(found, row=lambda person: Person(person), row_height=56, id_field="id", label="Team"),
    on_retry=reload,
)`,
      },
      {
        title: "Rows you can pick",
        text: "A row can hold a button. The lambda reads `picked`, so the row of the person picked shows it, and so does a row built later, when the list scrolls to it.",
        code: `picked, set_picked = state(-1)

VirtualList(
    found,
    row=lambda person: button(
        person["name"],
        aria_pressed="true" if person["id"] == picked else "false",
        on_click=lambda: set_picked(person["id"]),
        className="h-full w-full text-left aria-pressed:font-semibold",
    ),
    row_height=44,
    id_field="id",
    label="Team",
)`,
      },
    ],
    pitfalls: [
      {
        title: "Building every row yourself",
        text: "`VirtualList` takes the items, not their elements: built elements would be all 5,000 rows, the very thing it saves. Pass the list, and a `row` lambda it calls for the rows in view.",
        mistake: "rows_as_items",
        fix: `VirtualList(PEOPLE, row=lambda person: p(person["name"]), id_field="id", label="Team")`,
      },
      {
        title: "Passing the component as row",
        text: "`row` gives the elements for one item, so it takes a lambda that calls the component with the item, not the component itself.",
        mistake: "row_not_a_lambda",
        fix: `VirtualList(PEOPLE, row=lambda person: Person(person), id_field="id", label="Team")`,
      },
      {
        title: "Find in page sees only the rows on screen",
        text: "Only the rows in view are on the page, so the browser's own find (Ctrl+F, or Cmd+F) finds a name only once it has been scrolled to. That is why the list has a search of its own. A list that must be found by the browser, or read in full without the app, should be a plain list or a `Table` with pages.",
      },
      {
        title: "Pre-rendered HTML holds the first screenful",
        text: "A build writes each page's HTML for search engines, link previews and the moment before the script loads. For this list that is the first screenful of rows, not all 5,000. If every row must be in the HTML, for a search engine to read, use a plain list.",
      },
      {
        title: "Rows that grow",
        text: "Every row is `row_height` tall. Text that wraps, or a row that opens to show more, would spill into the next row: truncate the text, or give `row_height` room for the tallest row.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Into the search box, then to the list" },
      { keys: ["↑", "↓"], action: "Scroll the list a little" },
      { keys: ["Page Up", "Page Down"], action: "Scroll the list a screenful" },
      { keys: ["Home", "End"], action: "Go to the first or the last person" },
    ],
    related: ["search-as-you-type", "server-table", "load-more"],
  },
  chart: {
    exportName: "Revenue",
    intro:
      "A shop's revenue as a line chart: `spidder.ui`'s **LineChart**, drawn in Python with no JavaScript library. Pick **7 days**, **30 days** or **12 months** and it shows that range's numbers, under totals worked out in Python. Turn on **Compare with the period before** and the previous period is drawn behind it, in grey. The chart is summed up in a sentence, the arrow keys read it point by point, and its **Table** button shows the same numbers.",
    uses: [
      { label: "LineChart", href: "/components/line-chart" },
      { label: "Stat", href: "/components/stat" },
      { label: "Tabs", href: "/components/tabs" },
      { label: "Switch", href: "/components/switch" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Charts", href: "/docs/learn/charts" },
    ],
    frameHeight: 800,
    keyLines: [
      {
        title: "The numbers are plain Python",
        from: "def change(current: list, previous: list) -> float:",
        to: "return round((sum(current)",
        text: "Totals, averages and changes are worked out in Python, from the same lists the chart is drawn from, so they are tested like any other function and can't disagree with the picture.",
      },
      {
        title: "The chart in a sentence",
        from: "def describe(data: dict) -> str:",
        to: "f\"Highest {when(",
        text: "The dates, the total, which way it moved, and the best day, shown under the switch. It's the chart's point for anyone in a hurry, and a screen reader reads it before the chart, whose arrow keys then read each day.",
      },
      {
        title: "A row per point",
        from: "# A row per point, as LineChart takes them",
        to: "for i, label in enumerate(data[\"labels\"])",
        text: "`LineChart` takes rows, as `Table` does, and keys to read from them: `x=\"when\"` along the bottom, and the value up. Picking a range makes new rows, and the chart shows them.",
      },
      {
        title: "Three numbers at the top",
        from: "Stat(\"Total\"",
        to: "Stat(f\"Best {data['per']}\"",
        text: "`Stat` shows a number with how it moved: `change=20.2` reads ▲ 20.2% in green, with `since` after it. Its arrow and words say which way, so the colour is never the only sign.",
      },
      {
        title: "Comparing is one more key",
        from: "# One more key draws the period before",
        to: "prefix=\"$\",",
        text: "With the switch on, `y` is two keys: the first line in the accent and the second in grey behind it, as a period before is drawn, with a legend. `prefix=\"$\"` reads $5,410 in the tooltip and the table, and $5k on the axis.",
      },
    ],
    variations: [
      {
        title: "Bars instead of a line",
        text: "`BarChart` takes the same rows and keys: a bar for each point, from zero, with the period before in grey beside it.",
        code: `BarChart(rows, x="when", y=["this", "before"] if compare else "this", label=f"Revenue, {data['dates']}", prefix="$")`,
      },
      {
        title: "Numbers that arrive while you watch",
        text: "Load the points from your server and load them again every minute. Each load gives new rows, so the chart shows them by itself.",
        code: `@component
def OrdersNow():
    # [{"minute": "9:00", "orders": 12}, ...]: the last hour, a point a minute.
    hour, loading, error, reload = fetch("/api/orders/last-hour")
    every(60, lambda: reload())
    return LineChart(hour or [], x="minute", y="orders", label="Orders a minute, the last hour", empty="Loading…")`,
      },
      {
        title: "With a JavaScript chart library",
        text: "For a chart `spidder.ui` doesn't have, call a library through `@js`. This recipe used to draw its line with Chart.js: chart.js, beside app.py, makes the chart, and `use=` hands it the element and draws again when a list it reads changes. Chart.js 4.4.1, as the recipe loaded it, is 70 KB gzipped with its colour library, on top of the recipe's own 22 KB, and loads from a CDN, so the chart is blank until the CDN answers. Drawn by `LineChart`, the recipe is 28 KB gzipped in all, and its chart is in the pre-rendered page.",
        code: `@js("./chart.js", name="drawChart")
def draw_chart(element, labels: list, current: list, previous: list, kind: str): ...

div(
    className="relative h-64",
    role="img",
    aria_label=describe(data),
    use=lambda element: draw_chart(element, data["labels"], current, data["previous"] if compare else [], "line"),
)`,
      },
    ],
    pitfalls: [
      {
        title: "Adding a point to the list in place",
        text: "The chart shows new rows when the rows it was drawn from are replaced. `days.append(...)` would change the list the chart already has, so spidder refuses it: make a new list.",
        mistake: "append_in_place",
        fix: `def add_day():
    set_days(days + [{"day": "Thu", "revenue": 4670}])`,
      },
      {
        title: "With Chart.js: handing use= the function itself",
        text: "`use=` passes one thing, the element. A lambda says what else `draw_chart` needs, and so which state it reads, which is how spidder knows when to draw again.",
        mistake: "use_without_lambda",
        fix: `div(className="h-64", use=lambda element: draw_chart(element, labels, values, [], "line"))`,
      },
      {
        title: "With Chart.js: declaring its class with @js",
        text: "`@js(\"https://cdn.jsdelivr.net/npm/chart.js@4.4.1/auto/+esm\", name=\"Chart\")` builds, but the browser refuses to call a class without `new`. Wrap it in a function of your own, as chart.js does.",
      },
      {
        title: "With Chart.js: not taking the chart down",
        text: "What the function returns runs before each new draw and when the element leaves. Without it, every range picked would add another canvas, and Chart.js would keep the old charts and their listeners alive.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the ranges, the switch and Show as a table" },
      { keys: ["←", "→"], action: "Pick the previous or next range" },
      { keys: ["Space"], action: "Turn the comparison on or off" },
    ],
    related: ["sales-dashboard", "live-refresh", "server-table"],
  },
  "light-dark-switch": {
    exportName: "Appearance",
    intro:
      "An Appearance setting: a picture of each theme to pick from, and the sun-and-moon button in the corner. Both read `theme()` and call `set_theme()`, so picking one moves the other, and the whole page turns with them, spidder.ui's components included. The choice is kept in the browser: reload, or open the recipe in a tab of its own, and it starts in the theme last picked. The Light/Dark switch above the preview is the site's, and does the same from outside.",
    uses: [
      { label: "Dark mode", href: "/docs/dark-mode" },
      { label: "ThemeToggle", href: "/components/theme-toggle" },
      { label: "Icon", href: "/components/icon" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Accessibility", href: "/docs/accessibility" },
    ],
    frameHeight: 420,
    keyLines: [
      {
        title: "Two controls, one theme",
        from: "def Tile(look: dict):",
        to: "picked = theme() == look[\"value\"]",
        text: "Each tile asks `theme()` whether it is the one showing. `ThemeToggle` reads the same, so a click on either updates both: there is no state of your own to keep in step, and nothing passed between them.",
      },
      {
        title: "A real radio button under each picture",
        from: "input(",
        to: "className=\"peer sr-only\",",
        text: "The tiles are radio buttons with the same `name`, so the arrow keys move between them and a screen reader hears \"Light, radio button, 1 of 2\", in a group the `legend` names. The button is hidden from sight, not from screen readers, and the tile around it shows its focus with `has-focus-visible:`. Its `on_change` calls `set_theme` with the tile's own value.",
      },
      {
        title: "Pictures in their own colours",
        from: "# Each theme's picture is drawn",
        to: "{\"value\": \"dark\"",
        text: "The pictures have no `dark:` classes: each shows its theme whatever the page is in, so the Dark one stays dark on a light page. Everything else on the page has a dark partner for each colour it sets.",
      },
      {
        title: "Every colour with its dark partner",
        from: "className=\"w-full max-w-md rounded-2xl bg-white",
        to: "dark:shadow-black/60",
        text: "`bg-white dark:bg-zinc-900`, `text-zinc-500 dark:text-zinc-400`, a ring of `white/10` in place of a dark one: a `dark:` class applies while the page shows dark. `Icon` and `ThemeToggle`, from spidder.ui, bring their own.",
      },
      {
        title: "Say it out loud",
        from: "p(f\"Showing the {theme()} theme.\"",
        to: "p(f\"Showing the {theme()} theme.\"",
        text: "The line reads `theme()` too, and `role=\"status\"` makes a screen reader say it when it changes, so a click on the sun-and-moon button is heard as well as seen.",
      },
    ],
    variations: [
      {
        title: "Follow the device until they choose",
        text: "The page starts light until a visitor picks. Set `theme` to `\"auto\"` and it starts as the device is set, light or dark, and follows it while open, until a visitor picks one here.",
        code: `# pyproject.toml
[tool.spidder]
theme = "auto"`,
      },
      {
        title: "A button for the device's setting",
        text: "`set_theme(\"auto\")` hands the choice back to the device. `theme()` then says which of the two the device shows, so one tile stays ticked: it tells what is showing, not what was picked.",
        code: `Button("Match my device", variant="secondary", on_click=lambda: set_theme("auto"))`,
      },
      {
        title: "Only the button, made yourself",
        text: "`ThemeToggle` is a few lines: an icon picked by `theme()`, and a click that sets the other one.",
        code: `dark = theme() == "dark"
button(
    Icon("sun" if dark else "moon"),
    aria_label="Dark theme",
    aria_pressed="true" if dark else "false",
    on_click=lambda: set_theme("light" if dark else "dark"),
)`,
      },
    ],
    pitfalls: [
      {
        title: "Setting the theme while the page is built",
        text: "A component's body runs once, to build the page, and a call on a line of its own there is refused. Set the theme in a handler, when the visitor picks. The theme a page starts in is the `theme` setting.",
        mistake: "set_in_body",
        fix: `on_change=lambda _: set_theme(look["value"])`,
      },
      {
        title: "A theme of your own",
        text: "`set_theme` takes `\"light\"`, `\"dark\"` or `\"auto\"`, and any other word is an error when you build. A look of your own is `dark:` classes on the dark theme, not a third theme.",
        mistake: "unknown_choice",
        fix: `set_theme("dark")`,
      },
      {
        title: "Reading theme() outside a component",
        text: "`DARK = theme() == \"dark\"` at the top of the file would be worked out once, as the page loads, and never follow the theme again, so it is an error when you build. Read `theme()` in the component, where it updates.",
        mistake: "theme_at_top",
        fix: `dark = theme() == "dark"`,
      },
      {
        title: "dark: on a picture of a theme",
        text: "Give the Light picture `dark:` classes and it turns dark with the page, so both tiles show the same thing. A picture of a theme keeps its own colours.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the sun-and-moon button, then to the picked tile" },
      { keys: ["Enter", "Space"], action: "Switch from the button" },
      { keys: ["←", "→"], action: "Move between Light and Dark, which picks it" },
    ],
    related: ["remember-settings", "shared-cart", "pages-with-menu"],
  },
  "sales-dashboard": {
    exportName: "SalesDashboard",
    intro:
      "A shop's year on one page, with no JavaScript library. Three **sales cards** each answer what you'd ask next: is the number moving, and is it enough? Under them are the months beside the year before, the channels as a donut, and each quarter against its goal. Pick **Europe**, **Americas** or **Asia** and all of it follows, because every number is added up from the same rows.",
    uses: [
      { label: "Stat", href: "/components/stat" },
      { label: "BarChart", href: "/components/bar-chart" },
      { label: "Donut", href: "/components/donut" },
      { label: "GoalBars", href: "/components/goal-bars" },
      { label: "Card", href: "/components/card" },
      { label: "Tabs", href: "/components/tabs" },
      { label: "Computed values", href: "/docs/computed" },
    ],
    frameHeight: 1200,
    keyLines: [
      {
        title: "One function adds everything up",
        from: "def figures(region: str) -> dict:",
        to: "orders = by_month(rows, \"orders\")",
        text: "The region picks the rows, and every total, chart and goal is worked out from those rows and no others. So the donut, the months and the quarters always add up to the number on the first card, and the tests check that they do, for every region.",
      },
      {
        title: "A sales card is Stat and a goal",
        from: "return Card(",
        to: "className=\"bg-transparent p-0 shadow-none ring-0\",",
        text: "`Stat` already has the number, its change with ▲ or ▼, and its trend. It is a card of its own, so inside this one its surface is turned off with `className`, and the goal goes below it. The card is an ordinary component: Sales, Orders and Average order are three calls to it.",
      },
      {
        title: "Close to its goal, in words too",
        from: "share = now / goal * 100",
        to: "status = \"Goal met\" if met",
        text: "From 95% a goal is nearly there, and under that it is behind. The badge says it in words, so the colour is never the only sign. Under the bar are how much is left to go and, at its end, the goal.",
      },
      {
        title: "The page in a sentence",
        from: "def describe(data: dict) -> str:",
        to: "% of sales.\"",
        text: "The goal, the best month and the biggest channel, for anyone in a hurry. It is shown with `aria_live=\"polite\"`, so a screen reader reads the new sentence when a region is picked, and nobody has to go through the charts to learn what changed.",
      },
      {
        title: "One filter, one state",
        from: "region, set_region = state(\"World\")",
        to: "data = figures(region)",
        text: "The region is the only state on the page. `data` is worked out from it, so picking a region changes every card and chart at once, and there is no second copy of a total to keep in step.",
      },
    ],
    variations: [
      {
        title: "Sales from your server",
        text: "Send the same rows from your server and give them to the dashboard once they arrive: `SalesDashboard` and `figures` take them as `sales`, in place of `SALES`. Until then `fetch` gives `None`, and the page says it is loading.",
        code: `@component
def LiveSales():
    sales, loading, error, reload = fetch("/api/sales")
    return (
        SalesDashboard(sales)
        if sales
        else p("The sales didn't load. Try again in a minute." if error else "Loading the sales…", role="status")
    )`,
      },
      {
        title: "A number that should go down",
        text: "Returns, costs and waiting times are better when they fall. `good=\"down\"` shows a fall in green and a rise in red.",
        code: `Stat("Returns", f"{rate:.1f}%", change=change(rate, rate_before), since="vs the year before", good="down")`,
      },
      {
        title: "More regions than fit in a row",
        text: "`Select` takes the same list and the same state, and stays one line tall with fifty regions. The rest of the page doesn't change.",
        code: `Select(region, REGIONS, set_region, label="Region", className="mb-4 w-56")`,
      },
    ],
    pitfalls: [
      {
        title: "Keeping a total in state",
        text: "A total that follows from the region isn't state of its own: it is worked out from it. Give it a name in the component and it is right whenever the region changes.",
        mistake: "total_in_state",
        fix: `region, set_region = state("Europe")
total = SALES[region]`,
      },
      {
        title: "Using pandas on the page",
        text: "The page runs in the browser, and pandas doesn't. Group with pandas on your server and `fetch` the result, or add up in plain Python, as this recipe does.",
        mistake: "pandas_on_the_page",
        fix: `# server.py, on your server
@app.get("/api/channels")
def channels():
    orders = pd.read_csv("orders.csv")
    totals = orders.groupby("channel", as_index=False)["total"].sum()
    return totals.to_dict("records")

# app.py, on the page
channels, loading, error, reload = fetch("/api/channels")
Donut(channels or [], name="channel", value="total", label="Sales by channel", prefix="$")`,
      },
      {
        title: "Averaging the averages",
        text: "The three regions' average orders are $84.40, $82.61 and $89.20, which average $85.40. But the average order is $84.68: Europe has more than twice Asia's orders, so it counts for more. Add up the sales and the orders first, then divide.",
      },
      {
        title: "Rounding up to the goal",
        text: "99.7% rounds to 100%, and the card would call a goal met with sales still to make. `int(share)` rounds down, so 100% means it.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the regions, then each chart and its Table button" },
      { keys: ["←", "→"], action: "Pick the previous or next region, or read the previous or next bar" },
      { keys: ["Home", "End"], action: "The first or last region, or bar" },
    ],
    related: ["chart", "live-refresh", "server-table"],
  },
};
