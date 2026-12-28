/** The written-up recipes of "Browser and JavaScript", by id: what each adds to its line in src/lib/cookbook.ts. */
import type { RecipeReady } from "@/lib/cookbook";

export const browser: Record<string, RecipeReady> = {
  "remember-settings": {
    exportName: "Preferences",
    intro:
      "Preferences for a mail and calendar app that are still there when you come back. Every change is kept in the browser at once by `saved_state()`, so there is no Save button: the line under the title says what was saved, such as \"Theme saved: Dark.\", and the section you changed says **Saved**. Change something, reload the page, and it stays; open the page in a second tab, and it follows. A panel shows exactly what is kept. What comes back is checked before it is used, since it may be from an older version of the app or not there at all, and **Reset to defaults** forgets it. `saved_state()` needs spidder 0.24.7 or later.",
    uses: [
      { label: "saved_state", href: "/docs/saved-state" },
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
        title: "State the browser keeps",
        from: "kept, set_kept = saved_state(",
        to: "prefs = clean(kept)",
        text: "`saved_state` works as `state` does, and the browser keeps the value under `\"preferences\"`. It starts as `None`, which says that nothing was changed yet, so the page can tell a first visit from a later one. `prefs` is worked out from it: the settings the page uses, always complete and valid.",
      },
      {
        title: "Check what comes back",
        from: "def clean(stored: Optional[dict]) -> dict:",
        to: "return {name: stored[name] if valid[name] else DEFAULTS[name] for name in DEFAULTS}",
        text: "What a browser keeps outlives your code. It can hold nothing, a setting this version dropped, an option you renamed, or a number out of range. `clean` keeps each setting only if it makes sense now and takes the default for the rest, so one stale value never breaks the page or wipes the others.",
      },
      {
        title: "Save on every change",
        from: "def change(name: str, value):",
        to: "set_last(name)",
        text: "Every control calls one handler with its setting's name. `set_kept` shows the new settings and keeps them, in one step. With no Save button, people need to see that each change was kept, so the handler also notes which setting it was: the status line names it and its new value, and screen readers read it out.",
      },
      {
        title: "Reset forgets",
        from: "def reset():",
        to: "set_last(\"reset\")",
        text: "Going back to the defaults keeps `None`, not a copy of the defaults. The next visit is then like a first one, and later versions are free to change what the defaults are.",
      },
    ],
    variations: [
      {
        title: "Use the settings on every page",
        text: "At the top of a file, `saved_state` is shared by the whole app: any component imports `kept` and shows it, on any page.",
        code: `# settings.py
from spidder import saved_state

kept, set_kept = saved_state("preferences", None)

# inbox.py
from settings import kept

@component
def Inbox():
    prefs = clean(kept)
    return div(..., style=f"font-size: {prefs['text_size']}px")`,
      },
      {
        title: "Remember one small thing",
        text: "A single choice needs no checking, such as a welcome message someone has closed. If what was kept is not a boolean, spidder starts with `False`.",
        code: `@component
def Welcome():
    dismissed, set_dismissed = saved_state("welcome-dismissed", False)
    return div(
        Alert(
            "Welcome to Orbit",
            p("Your inbox, calendar and projects, in one place."),
            Button("Got it", on_click=lambda: set_dismissed(True), size="sm", className="mt-3"),
        )
        if not dismissed
        else None,
    )`,
      },
    ],
    pitfalls: [
      {
        title: "Making the name from data",
        text: "The name is written out in quotes, so that what an app keeps can be read in its code. To keep a value for each of several things, keep one dict of them.",
        mistake: "name_from_data",
        fix: `muted, set_muted = saved_state("muted", {})
return Switch(
    muted.get(channel, False),
    on_change=lambda on: set_muted({**muted, channel: on}),
    label=f"Mute {channel}",
)`,
      },
      {
        title: "Promising that it was saved",
        text: "A browser can refuse to keep anything: its storage is full or switched off, or the page is in a frame that isn't allowed to. The app then works until the page closes, and only the console says so: `saved_state` doesn't tell your code. What must not be lost belongs on a server.",
      },
      {
        title: "Keeping secrets there",
        text: "Every script on the page can read what the browser keeps, including any library it loads, and so can anyone who uses the browser. Keep preferences there, not sign-in tokens or personal details.",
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
        Button(
            "Copied!" if showing else label,
            on_click=lambda: copy_text(text, {"n": answer["n"] + 1}, set_answer),
            icon="check" if showing else "copy",
            variant="secondary",
            size="sm",
        ),
        span([CopiedFor(2, on_done=lambda: set_over(n), key=n) for n in ([answer["n"]] if showing else [])]),
    )

CopyButton("https://orbit.example/invite/7KQ2", label="Copy invite link")`,
      },
      {
        title: "Say it in a toast",
        text: "spidder.ui's `Toast` has a timer of its own and is read out by screen readers, so it can stand in for both `CopiedFor` and the status line. Keyed by the copy's number, it starts over on each copy too.",
        code: `div(
    [
        Toast(f"Copied the {names[copied_id]} key.", on_close=lambda: set_over(n), seconds=2, tone="success", key=n)
        for n in ([answer["n"]] if showing else [])
    ],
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
};
