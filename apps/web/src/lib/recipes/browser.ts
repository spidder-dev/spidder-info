/** The written-up recipes of "Browser and JavaScript", by id: what each adds to its line in src/lib/cookbook.ts. */
import type { RecipeReady } from "@/lib/cookbook";

export const browser: Record<string, RecipeReady> = {
  "remember-settings": {
    exportName: "Preferences",
    intro:
      "Preferences for a mail and calendar app that are still there when you come back. Every change is saved in the browser's **local storage** at once, so there is no Save button: the line under the title says what was saved, such as \"Theme saved: Dark.\", and the section you changed says **Saved**. Settings are read back when the page opens: change something, reload the page, and it stays. A panel shows exactly what is stored. What comes back is checked before it is used, since it may be from an older version of the app or not there at all, and **Reset to defaults** forgets it. Local storage is a browser feature spidder doesn't wrap, so three small JavaScript functions in `storage.js` reach it through `@js`. This recipe loads that file from the cookbook's repository, so app.py runs on its own; in your own app, save it beside app.py and write `@js(\"./storage.js\", name=\"loadJson\")`.",
    uses: [
      { label: "@js", href: "/docs/javascript" },
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "json and isinstance", href: "/docs/learn/standard-library" },
      { label: "RadioGroup", href: "/components/radio-group" },
      { label: "Slider", href: "/components/slider" },
      { label: "Select", href: "/components/select" },
      { label: "Switch", href: "/components/switch" },
    ],
    frameHeight: 800,
    keyLines: [
      {
        title: "Three functions from JavaScript",
        from: "# storage.js is the few lines",
        to: "def forget(key: str): ...",
        text: "Each `@js` declaration names a function in storage.js and says what it takes and gives, so every call is checked like Python's. `load_json` gives a dict or `None`, `save_json` says whether the browser kept it, and `forget` removes it. The JavaScript does the parsing and catches every error, so Python only ever sees settings or nothing.",
      },
      {
        title: "Read once, when the page opens",
        from: "stored = load_json(store)",
        to: "status, set_status = state(",
        text: "What storage holds becomes the starting value of `prefs`. From then on the page works from state, as any other page does, and storage is only written to: there is no need to read it again while the page is open.",
      },
      {
        title: "Check what comes back",
        from: "def clean(stored: Optional[dict]) -> dict:",
        to: "return {name: stored[name] if valid[name] else DEFAULTS[name] for name in DEFAULTS}",
        text: "Storage outlives your code. It can hold nothing, a setting this version dropped, an option you renamed, or a number out of range. `clean` keeps each setting only if it makes sense now and takes the default for the rest, so one stale value never breaks the page or wipes the others.",
      },
      {
        title: "Save on every change",
        from: "def change(name: str, value):",
        to: "set_status(\"failed\")",
        text: "Every control calls one handler with its setting's name. It makes a new dict with `{**prefs, name: value}`, shows it, notes which setting it was, and saves it. With no Save button, people need to see that each change was kept: the status line names the setting and its new value, so it changes with every save and screen readers read it out. If the browser refuses, the page says so and carries on: the change lasts until the page is closed.",
      },
      {
        title: "Reset forgets",
        from: "def reset():",
        to: "set_status(\"reset\")",
        text: "Going back to the defaults removes the stored copy rather than saving the defaults over it. The next visit then really is a first visit, and later versions are free to change what the defaults are.",
      },
    ],
    variations: [
      {
        title: "Keep other tabs in step",
        text: "When a page changes local storage, the browser fires a `storage` event in the site's other open tabs (never in the tab that made the change). Add a `watch(key, report)` function to storage.js that listens for it, calls `report` with what was saved under `key`, and returns a function that stops listening. Then `use=` ties it to Preferences' lifetime. `set_prefs` is passed as it is, since what another tab of this app saved is already clean; if tabs could be running different versions, keep the stored dict in state and work out `prefs = clean(...)` from it.",
        code: `@js("./storage.js", name="watch")
def watch(key: str, report: Callable[[Optional[dict]], None]): ...

# In Preferences: the outer div listens for as long as it is on the page.
return div(
    use=lambda element: watch(store, set_prefs),
    className="w-full max-w-4xl ...",
    children=[...],
)`,
      },
      {
        title: "Remember one small thing",
        text: "The same two functions remember a single choice, such as a welcome message someone has closed. What is stored is only a marker: `load_json` gives `None` until it is there.",
        code: `@component
def Welcome():
    dismissed, set_dismissed = state(load_json("orbit.welcome") is not None)

    def dismiss():
        set_dismissed(True)
        save_json("orbit.welcome", {"dismissed": True})

    return div(
        children=[
            Alert(
                "Welcome to Orbit",
                children=[
                    p("Your inbox, calendar and projects, in one place."),
                    Button("Got it", on_click=dismiss, size="sm", className="mt-3"),
                ],
            )
            if not dismissed
            else None,
        ]
    )`,
      },
    ],
    pitfalls: [
      {
        title: "Saving in the component's body",
        text: "A component's body runs every time the component is drawn, so it only works out values. Save where the change happens, in the handler.",
        mistake: "save_in_body",
        fix: `def change(name: str, value):
    new = {**prefs, name: value}
    set_prefs(new)
    if save_json(store, new):
        set_status("saved")`,
      },
      {
        title: "Naming localStorage in @js",
        text: "`@js` takes a file of your own or a URL. `@js(\"localStorage\", name=\"getItem\")` is read as the name of an npm package, and the error suggests a CDN address for it. Reach browser objects from a small file, as storage.js does.",
      },
      {
        title: "Assuming storage always works",
        text: "Storage can be full, switched off, or blocked for a page inside a frame, and then every call throws. storage.js catches each error: `save_json` returns `False`, and the app says it can't save and keeps working from state.",
      },
      {
        title: "Keeping secrets there",
        text: "Every script on the page can read local storage, including any library it loads. Keep preferences there, not sign-in tokens or personal details.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Move through the settings, in order" },
      { keys: ["←", "→"], action: "Choose a theme or density, which saves it, or change the text size" },
      { keys: ["Space"], action: "Turn Daily summary or Sounds on or off" },
    ],
    related: ["unsaved-changes", "copy-to-clipboard", "chart"],
  },
  "copy-to-clipboard": {
    exportName: "ApiKeys",
    intro:
      "A settings page with three API keys, each hidden apart from its kind and last four characters. **Copy** puts the whole key on the clipboard and the button says **Copied!** for two seconds. Copy again and the two seconds start over; copy another key and the message moves to that one. The clipboard is a browser feature spidder doesn't wrap, so a few lines of JavaScript in `clipboard.js` reach it through `@js`, and the browser can refuse: it may, for a page that isn't focused, isn't served over HTTPS, or sits in a frame that isn't allowed to. Then the key is shown in full in a field, ready to copy by hand. This recipe loads clipboard.js from the cookbook's repository, so app.py runs on its own; in your own app, save it beside app.py and write `@js(\"./clipboard.js\", name=\"copyText\")`.",
    uses: [
      { label: "@js", href: "/docs/javascript" },
      { label: "after()", href: "/docs/lifetime" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "state", href: "/docs/state" },
      { label: "Button", href: "/components/button" },
      { label: "Badge", href: "/components/badge" },
      { label: "Alert", href: "/components/alert" },
    ],
    frameHeight: 660,
    keyLines: [
      {
        title: "The answer comes later",
        from: "name=\"copyText\")",
        to: "def copy_text(",
        text: "Writing to the clipboard takes a moment and can fail, so `copy_text` gives nothing back. It takes a setter as `report` instead, and the JavaScript calls it with the `tag` it was given plus `ok`, once the browser has answered.",
      },
      {
        title: "Each copy is numbered",
        from: "def copy(key_info: dict):",
        to: "set_answer({**tag, \"ok\": clipboard == \"allow\"})",
        text: "The tag says which key was copied and counts the copies, so two copies of the same key are still two different answers. Tests pass `clipboard=\"allow\"` or `\"refuse\"` and get an answer at once, since a browser with nobody at it may refuse the real clipboard on one run and allow it on the next.",
      },
      {
        title: "\"Copied!\" is worked out",
        from: "showing = answer[\"ok\"]",
        to: "refused_id = ",
        text: "`over` is the number of the copy whose two seconds are up. The message shows while the last answer was a yes and its time isn't over, and only on the key that answer names. There is no flag to switch off.",
      },
      {
        title: "The timer is a component",
        from: "def CopiedFor(",
        to: "after(seconds, lambda: on_done())",
        text: "`after` belongs to a component's body and runs once, a set time after the component appears, unless it leaves first. So two seconds of \"Copied!\" is a small, hidden component that holds the timer.",
      },
      {
        title: "A key per copy starts the two seconds over",
        from: "CopiedFor(COPIED_SECONDS",
        to: "for n in ([answer[\"n\"]] if showing else [])",
        text: "A list of at most one `CopiedFor`, keyed by the copy's number. Copying again makes a new number, so the old timer leaves with its component and a new one starts from two. With `CopiedFor(...) if showing else None`, it would keep the first timer, part way through.",
      },
      {
        title: "Said out loud",
        from: "# Said to screen readers",
        to: "role=\"status\",",
        text: "A screen reader may not read out a button's new label. A status line, hidden from view, says which key was copied whenever it changes.",
      },
    ],
    variations: [
      {
        title: "A Copy button of your own",
        text: "For a single thing to copy, such as an invite link, the button can hold all of it: the answer, the copy whose time is up, and the timer.",
        code: `@component
def CopyButton(text: str, label: str = "Copy"):
    answer, set_answer = state({"n": 0, "ok": False})
    over, set_over = state(0)
    showing = answer["ok"] and answer["n"] != over
    return span(
        children=[
            Button(
                "Copied!" if showing else label,
                on_click=lambda: copy_text(text, {"n": answer["n"] + 1}, set_answer),
                icon="check" if showing else "copy",
                variant="secondary",
                size="sm",
            ),
            span(children=[CopiedFor(2, on_done=lambda: set_over(n), key=n) for n in ([answer["n"]] if showing else [])]),
        ]
    )

CopyButton("https://orbit.example/invite/7KQ2", label="Copy invite link")`,
      },
      {
        title: "Say it in a toast",
        text: "spidder.ui's `Toast` has a timer of its own and is read out by screen readers, so it can stand in for both `CopiedFor` and the status line. Keyed by the copy's number, it starts over on each copy too.",
        code: `div(
    children=[
        Toast(f"Copied the {names[copied_id]} key.", on_close=lambda: set_over(n), seconds=2, tone="success", key=n)
        for n in ([answer["n"]] if showing else [])
    ]
)`,
      },
    ],
    pitfalls: [
      {
        title: "Keying the timer by state",
        text: "A list's key must come from the row's own item, so it stays the same while other state changes. Here the item is the copy's number, `n`.",
        mistake: "key_from_state",
        fix: `CopiedFor(COPIED_SECONDS, on_done=lambda: set_over(n), key=n)
for n in ([answer["n"]] if showing else [])`,
      },
      {
        title: "Choosing the whole list with if and else",
        text: "`children=[...] if showing else []` is refused: children are a list. Put the condition inside it, on an item or in the comprehension.",
        mistake: "timer_if_else",
        fix: `div(children=[CopiedFor(2, on_done=lambda: set_over(n), key=n) for n in ([copies] if showing else [])])`,
      },
      {
        title: "Reading the answer from the call",
        text: "`ok = copy_text(...)` gives you nothing useful: the browser answers after the handler has finished. Pass a setter and read the answer from state.",
      },
      {
        title: "Secrets in the page",
        text: "The keys are in this app's code to keep it short. A real app keeps them on the server and shows a key once, when it's made, or fetches it when it's copied.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To each key's Copy button" },
      { keys: ["Enter"], action: "Copy the key" },
      { keys: ["Ctrl", "C"], action: "Copy the key by hand from the field shown when the browser refuses (⌘C on a Mac)" },
    ],
    related: ["remember-settings", "undo-delete", "session-timeout"],
  },
  chart: {
    exportName: "Revenue",
    intro:
      "A shop's revenue as a line chart drawn by **Chart.js**, a JavaScript library, through `@js`. Pick **7 days**, **30 days** or **12 months** and the chart is drawn again with that range's numbers, under totals worked out in Python. Turn on **Compare with the period before** and the previous period is drawn behind as a dashed line. A canvas has nothing in it to read out, so the chart also says what it shows in words for screen readers, and **Show as a table** gives the exact numbers. The recipe's `chart.js` is about eighty lines that hand the numbers to Chart.js and return a function that takes the chart down. This recipe loads it from the cookbook's repository, and Chart.js from jsDelivr: about 70 KB gzipped, on top of the size given under the preview. In your own app, save it beside app.py and write `@js(\"./chart.js\", name=\"drawChart\")`.",
    uses: [
      { label: "@js", href: "/docs/javascript" },
      { label: "use=", href: "/docs/learn/javascript" },
      { label: "Charts", href: "/docs/learn/charts" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Tabs", href: "/components/tabs" },
      { label: "Switch", href: "/components/switch" },
      { label: "Table", href: "/components/table" },
    ],
    frameHeight: 760,
    keyLines: [
      {
        title: "One function, declared in Python",
        from: "name=\"drawChart\")",
        to: "def draw_chart(",
        text: "Chart.js is a big library with a class at its heart, made with `new Chart(...)`. A small function in chart.js does that, and the declaration says what it takes, so calls to it are checked. `element` has no type: it is the element `use=` hands over.",
      },
      {
        title: "The numbers are plain Python",
        from: "def change(current: list, previous: list) -> float:",
        to: "return round((sum(current)",
        text: "Totals, averages and changes are worked out in Python, from the same lists the chart is drawn from, so they are tested like any other function and can't disagree with the picture.",
      },
      {
        title: "The chart in words",
        from: "def describe(data: dict) -> str:",
        to: "f\"Highest {when(",
        text: "A screen reader can't see a canvas. The chart's element has `role=\"img\"` and this sentence as its label: the dates, the total, which way it moved, and the best day.",
      },
      {
        title: "use= draws, and draws again",
        from: "# New lists in",
        to: "use=lambda element: draw_chart(element, labels, current, previous, \"line\"),",
        text: "`use=` calls the lambda with the element once it is on the page. When `labels`, `current` or `previous` changes, spidder first calls what the last call returned, which destroys that chart, then calls the lambda again. Pick a range and you get a new chart with the new numbers, and nothing left over from the old one.",
      },
      {
        title: "Comparing is one more list",
        from: "previous = data[\"previous\"] if compare else []",
        to: "previous = data[\"previous\"] if compare else []",
        text: "With the switch off, chart.js gets an empty list and draws one line. Turned on, it gets the period before, and the change in `previous` alone is enough to draw again.",
      },
      {
        title: "The table, from the same numbers",
        from: "# The same numbers as a table",
        to: "for i in range(len(labels))",
        text: "The table is the chart's other view, built from the same lists, with the \"Period before\" column only while comparing. `Table` sorts by a column when its header is clicked, so the money stays a number in each row and `cell` formats it.",
      },
    ],
    variations: [
      {
        title: "Bars instead of a line",
        text: "chart.js takes `kind` as its last argument: `\"bar\"` draws a bar for each point, with the period before in grey beside it.",
        code: `use=lambda element: draw_chart(element, labels, current, previous, "bar"),`,
      },
      {
        title: "Numbers that arrive while you watch",
        text: "Load the points from your server and load them again every minute. Each load gives new lists, so the chart is drawn again by itself.",
        code: `@component
def OrdersNow():
    # {"minutes": ["9:00", "9:01", ...], "orders": [12, 15, ...]}: the last hour, a point a minute.
    hour, loading, error, reload = fetch("/api/orders/last-hour")
    every(60, lambda: reload())
    return div(
        children=[
            div(
                className="relative h-48",
                role="img",
                aria_label=f"Orders a minute, the last hour: {hour['orders'][-1]} in the last minute.",
                use=lambda element: draw_chart(element, hour["minutes"], hour["orders"], [], "line"),
            )
            if hour
            else None,
        ]
    )`,
      },
    ],
    pitfalls: [
      {
        title: "Adding a point to the list in place",
        text: "The chart is drawn again when a value it was drawn from is replaced. `values.append(...)` would change the list the chart already has, so spidder refuses it: make a new list.",
        mistake: "append_in_place",
        fix: `def add_day():
    set_labels(labels + ["Thu"])
    set_values(values + [4670])`,
      },
      {
        title: "Handing use= the function itself",
        text: "`use=` passes one thing, the element. A lambda says what else `draw_chart` needs, and so which state it reads, which is how spidder knows when to draw again.",
        mistake: "use_without_lambda",
        fix: `div(className="h-64", use=lambda element: draw_chart(element, labels, values, [], "line"))`,
      },
      {
        title: "Declaring Chart.js's class with @js",
        text: "`@js(\"https://cdn.jsdelivr.net/npm/chart.js@4.4.1/auto/+esm\", name=\"Chart\")` builds, but the browser refuses to call a class without `new`. Wrap it in a function of your own, as chart.js does.",
      },
      {
        title: "Not taking the chart down",
        text: "What the function returns runs before each new draw and when the element leaves. Without it, every range picked would add another canvas, and Chart.js would keep the old charts and their listeners alive.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the ranges, the switch and Show as a table" },
      { keys: ["←", "→"], action: "Pick the previous or next range" },
      { keys: ["Space"], action: "Turn the comparison on or off" },
    ],
    related: ["live-refresh", "server-table", "remember-settings"],
  },
};
