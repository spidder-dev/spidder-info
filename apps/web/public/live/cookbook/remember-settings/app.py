"""Remember settings across visits.

Preferences that are still there when you come back: every change is saved
in the browser at once, by saved_state(), and is there on the next visit and
in the app's other open tabs. What comes back is checked before it is used,
since it may be from an older version of the app, or not there at all.
"""

import json
from typing import Optional

from spidder import component, saved_state, state, div, h1, h2, li, p, span, ul
from spidder.ui import Button, Icon, RadioGroup, Select, Slider, Switch

DEFAULTS = {
    "theme": "light",
    "density": "comfortable",
    "text_size": 14,
    "start_page": "Inbox",
    "week_start": "Monday",
    "daily_summary": True,
    "sounds": False,
}

THEMES = [
    {"value": "light", "label": "Light", "description": "Dark text on white"},
    {"value": "dark", "label": "Dark", "description": "Light text on near-black"},
]
DENSITIES = [
    {"value": "comfortable", "label": "Comfortable", "description": "Room to breathe"},
    {"value": "compact", "label": "Compact", "description": "More on screen"},
]
START_PAGES = ["Inbox", "Calendar", "Projects"]
WEEK_STARTS = ["Monday", "Sunday"]

# What each setting is called on the page, to say which one was saved.
LABELS = {
    "theme": "Theme",
    "density": "Density",
    "text_size": "Text size",
    "start_page": "Start page",
    "week_start": "Week starts on",
    "daily_summary": "Daily summary",
    "sounds": "Sounds",
}
APPEARANCE = ["theme", "density", "text_size"]

MESSAGES = [
    {"from": "Grace Hopper", "subject": "Launch checklist", "time": "9:41"},
    {"from": "Alan Turing", "subject": "Re: Q1 hiring plan", "time": "8:15"},
    {"from": "Ada Lovelace", "subject": "Board deck, final", "time": "Mon"},
]


def clean(stored: Optional[dict]) -> dict:
    """The settings to use: what was stored, where it is still valid, and the defaults for the rest.

    The browser can hold anything: nothing on a first visit, a setting this version no longer has, or a
    value from an older one. Each setting is taken only if it makes sense now.
    """
    if not isinstance(stored, dict):
        return dict(DEFAULTS)
    valid = {
        "theme": stored.get("theme") in [t["value"] for t in THEMES],
        "density": stored.get("density") in [d["value"] for d in DENSITIES],
        "text_size": isinstance(stored.get("text_size"), int) and 13 <= stored.get("text_size", 0) <= 17,
        "start_page": stored.get("start_page") in START_PAGES,
        "week_start": stored.get("week_start") in WEEK_STARTS,
        "daily_summary": isinstance(stored.get("daily_summary"), bool),
        "sounds": isinstance(stored.get("sounds"), bool),
    }
    return {name: stored[name] if valid[name] else DEFAULTS[name] for name in DEFAULTS}


def shown(name: str, value) -> str:
    """A setting's value the way the page says it: "Dark", "15 px", "on"."""
    if isinstance(value, bool):
        return "on" if value else "off"
    if name == "text_size":
        return f"{value} px"
    return str(value).capitalize()


@component
def Section(title: str, children: list, saved: bool = False):
    # `saved` marks the section whose setting was saved last, next to what changed.
    return div(
        div(
            h2(title, className="text-sm font-semibold text-zinc-950 dark:text-zinc-50"),
            span(
                Icon("check", size="sm"),
                span("Saved"),
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300",
            )
            if saved
            else None,
            className="flex items-center justify-between gap-3",
        ),
        div(children, className="mt-4 flex flex-col gap-5"),
        className="border-t border-zinc-100 dark:border-zinc-800 px-5 py-5 first:border-t-0 sm:px-6",
    )


@component
def Preview(prefs: dict):
    """A small inbox drawn with the settings, so each change shows at once."""
    dark = prefs["theme"] == "dark"
    compact = prefs["density"] == "compact"
    return div(
        div(
            span(prefs["start_page"], className="font-semibold"),
            span(
                "Week of Mon 21" if prefs["week_start"] == "Monday" else "Week of Sun 20",
                className="text-[0.8em] " + ("text-zinc-400" if dark else "text-zinc-500 dark:text-zinc-400"),
            ),
            className="flex items-center justify-between border-b px-4 py-2.5 "
            + ("border-white/10" if dark else "border-zinc-100 dark:border-zinc-800"),
        ),
        ul(
            [
                li(
                    div(
                        span(m["from"], className="truncate font-medium"),
                        span(m["time"], className="text-[0.8em] " + ("text-zinc-400" if dark else "text-zinc-500 dark:text-zinc-400")),
                        className="flex items-baseline justify-between gap-3",
                    ),
                    p(m["subject"], className="truncate " + ("text-zinc-400" if dark else "text-zinc-500 dark:text-zinc-400")),
                    key=m["subject"],
                    className="px-4 " + ("py-1.5" if compact else "py-3"),
                )
                for m in MESSAGES
            ],
            className="divide-y " + ("divide-white/10" if dark else "divide-zinc-100 dark:divide-zinc-800"),
        ),
        aria_label="Preview",
        role="img",
        className="overflow-hidden rounded-xl ring-1 transition-colors "
        + ("bg-zinc-950 text-zinc-100 ring-white/10" if dark else "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 ring-zinc-950/10 dark:ring-white/[0.14]"),
        style=f"font-size: {prefs['text_size']}px",
    )


@component
def Preferences():
    # What the browser holds under "preferences": None until a setting is changed.
    kept, set_kept = saved_state("preferences", None)
    prefs = clean(kept)
    # The setting changed last on this visit, so the page can say which one was saved.
    last, set_last = state("")

    def change(name: str, value):
        set_kept({**prefs, name: value})
        set_last(name)

    def reset():
        set_kept(None)
        set_last("reset")

    changed = len([name for name in DEFAULTS if prefs[name] != DEFAULTS[name]])
    # Says which setting was saved and what to, so the line changes with every save.
    if kept is None:
        note = "Back to the defaults." if last == "reset" else "Using the defaults."
    elif last in LABELS:
        note = f"{LABELS[last]} saved: {shown(last, prefs[last])}."
    else:
        note = "Using your saved settings."
    saved = kept is not None and last in LABELS
    saved_here = saved and last in APPEARANCE

    return div(
        div(
            div(
                h1("Preferences", className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"),
                p(
                    Icon("check", size="sm"),
                    span(note),
                    role="status",
                    className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400",
                ),
                className="min-w-0 flex-1",
            ),
            Button(
                "Reset to defaults",
                on_click=reset,
                variant="secondary",
                size="sm",
                disabled=changed == 0,
            ),
            className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-zinc-100 dark:border-zinc-800 px-5 py-5 sm:px-6",
        ),
        div(
            div(
                Section(
                    "Appearance",
                    saved=saved_here,
                    children=[
                        RadioGroup(
                            THEMES, prefs["theme"], on_change=lambda v: change("theme", v),
                            label="Theme", variant="cards", columns=2,
                        ),
                        RadioGroup(
                            DENSITIES, prefs["density"], on_change=lambda v: change("density", v),
                            label="Density", variant="cards", columns=2,
                        ),
                        Slider(
                            prefs["text_size"], on_input=lambda v: change("text_size", int(v)),
                            label="Text size", min=13, max=17, step=1, suffix=" px",
                        ),
                    ],
                ),
                Section(
                    "Calendar and mail",
                    saved=saved and not saved_here,
                    children=[
                        div(
                            Select(prefs["start_page"], START_PAGES,
                                   on_change=lambda v: change("start_page", v), label="Start page"),
                            Select(prefs["week_start"], WEEK_STARTS,
                                   on_change=lambda v: change("week_start", v), label="Week starts on"),
                            className="grid gap-4 sm:grid-cols-2",
                        ),
                        Switch(prefs["daily_summary"], on_change=lambda v: change("daily_summary", v),
                               label="Daily summary",
                               description="An email at 8:00 with what's due today."),
                        Switch(prefs["sounds"], on_change=lambda v: change("sounds", v),
                               label="Sounds", description="A soft chime when a message arrives."),
                    ],
                ),
            ),
            div(
                h2("Preview", className="text-sm font-semibold text-zinc-950 dark:text-zinc-50"),
                p("How your inbox looks with these settings.", className="mt-1 text-sm text-zinc-500 dark:text-zinc-400"),
                div(Preview(prefs), className="mt-4"),
                h2("Kept in this browser", className="mt-6 text-sm font-semibold text-zinc-950 dark:text-zinc-50"),
                p(
                    span("Under "),
                    span("preferences", className="font-mono text-[13px] text-zinc-700 dark:text-zinc-300"),
                    className="mt-1 text-sm text-zinc-500 dark:text-zinc-400",
                ),
                div(
                    p(json.dumps(kept, indent=2), className="whitespace-pre") if kept
                    else p("Nothing yet: change a setting.", className="font-sans text-zinc-500 dark:text-zinc-400"),
                    className="mt-3 overflow-x-auto rounded-lg bg-white dark:bg-zinc-900 px-3 py-2.5 font-mono text-xs leading-5 "
                    "text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-950/10 dark:ring-white/[0.14]",
                ),
                className="border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/35 px-5 py-5 md:border-t-0 md:border-l sm:px-6",
            ),
            className="grid md:grid-cols-[minmax(0,1fr)_300px]",
        ),
        className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 "
        "shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10",
    )
