"""Live log.

Your server's log, each line on the page as soon as it is written. Pause
it, or scroll up, and the screen stays still while new lines are counted.
Filter by level, search, and open a line for its details. If the connection
drops, it comes back by itself and misses nothing.
"""

from typing import Callable, Optional

from spidder import component, every, fetch, focus, js, state, button, div, h1, header, input, li, p, span, ul
from spidder.ui import Button, Icon

# clipboard.js is the few lines of JavaScript that reach the clipboard, from the Copy to clipboard recipe. In your
# own app, save it beside app.py and write @js("./clipboard.js", ...).


@js("https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@eafa55e54820e2bc18e3065742016f71bdf5a37d/apps/web/spidder/cookbook/copy-to-clipboard/clipboard.js", name="copyText")
def copy_text(text: str, tag: dict, report: Callable[[dict], None]): ...


# How many lines to keep: the oldest go first, so a page left open all day stays quick.
LIMIT = 500
# How long to wait before connecting again, in seconds.
RETRY = 3
# The chart: one bar for every two seconds of the last minute.
BARS = 30
SECONDS = 2

LEVELS = [("All", ""), ("Warnings", "WARN"), ("Errors", "ERROR")]
DOTS = {"WARN": "bg-amber-500", "ERROR": "bg-red-500"}
ROWS = {
    "INFO": "border-transparent hover:bg-zinc-950/[0.03] dark:hover:bg-white/[0.04]",
    "WARN": "border-amber-500 bg-amber-50 dark:bg-amber-500/10",
    "ERROR": "border-red-500 bg-red-50 dark:bg-red-500/10",
}
WORDS = {
    "INFO": "text-zinc-500 dark:text-zinc-400",
    "WARN": "font-medium text-amber-700 dark:text-amber-300",
    "ERROR": "font-medium text-red-700 dark:text-red-400",
}


def count(lines: list, level: str) -> int:
    return len([line for line in lines if level in ("", line["level"])])


def bars(lines: list) -> list:
    """How many lines, and how many of them errors, in each stretch of the last minute."""
    now = lines[-1]["at"] // SECONDS if lines else 0
    recent = [(now - line["at"] // SECONDS, line["level"] == "ERROR") for line in lines if now - line["at"] // SECONDS < BARS]
    return [
        {"ago": ago, "lines": len([1 for a, error in recent if a == ago]), "errors": len([1 for a, error in recent if a == ago and error])}
        for ago in range(BARS - 1, -1, -1)
    ]


@component
def LogLine(line: dict):
    open, set_open = state(False)
    copied, set_copied = state({})
    details = [f"{name}: {value}" for name, value in line["details"].items()]
    return li(
        button(
            # The spaces keep the parts of a line apart when it is read out.
            span(line["time"][:8], span(line["time"][8:], className="hidden sm:inline"), className="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400"),
            " ",
            span(line["level"], className="w-10 shrink-0 " + WORDS[line["level"]]),
            " ",
            span(line["service"], className="hidden w-12 shrink-0 text-zinc-500 dark:text-zinc-400 sm:inline"),
            " ",
            span(line["message"], className="min-w-0 flex-1 text-zinc-900 dark:text-zinc-100 " + ("break-words" if open else "truncate")),
            type="button",
            aria_expanded="true" if open else "false",
            on_click=lambda: set_open(not open),
            className="flex w-full cursor-pointer gap-3 py-1 pr-4 pl-3.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:pl-4.5",
        ),
        div(
            div(
                [p(detail, key=detail, className="break-words") for detail in details],
                className="min-w-0 flex-1 text-zinc-700 dark:text-zinc-300",
            ),
            button(
                Icon("check" if copied.get("ok") else "copy", size="sm"),
                type="button",
                aria_label="Copied" if copied.get("ok") else "Copy this line",
                title="Your browser didn't allow it" if copied.get("ok") == False else None,
                on_click=lambda: copy_text("\n".join([f"{line['time']} {line['level']} {line['service']} {line['message']}"] + details), {}, set_copied),
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-zinc-500 dark:text-zinc-400 hover:bg-zinc-950/5 dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-accent",
            ),
            className="mt-0.5 mr-4 mb-2 ml-3.5 flex gap-2 rounded-lg bg-white dark:bg-zinc-950/60 py-2 pr-2 pl-3 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 sm:ml-24",
        )
        if open
        else None,
        className="flow-root border-l-3 " + ROWS[line["level"]],
    )


@component
def Log():
    # Lines from earlier connections, and the last line this connection was asked to start after.
    kept, set_kept = state([])
    after, set_after = state(0)
    # The server never finishes answering: fresh gains a line each time it writes one.
    fresh, connected, error, reload = fetch(f"/api/logs?after={after}", stream="jsonl")
    waited, set_waited = state(0)

    newest_kept = kept[-1]["id"] if kept else 0
    lines = (kept + [line for line in (fresh or []) if line["id"] > newest_kept])[-LIMIT:]
    newest = lines[-1]["id"] if lines else 0

    # While paused, the lines as they were then. They go on arriving in `lines`.
    held, set_held = state(None)
    by_scroll, set_by_scroll = state(False)
    paused = held is not None
    shown = held if held is not None else lines
    last_shown = shown[-1]["id"] if shown else 0
    waiting = len([line for line in lines if line["id"] > last_shown])

    level, set_level = state("")
    query, set_query = state("")
    words = query.strip().lower()
    matches = [
        line for line in shown if level in ("", line["level"]) and (words == "" or words in f"{line['service']} {line['message']}".lower())
    ]

    def connect():
        set_waited(0)
        if newest == after:
            reload()
        else:
            # Keep what came, and ask for what was written after it.
            set_kept(lines)
            set_after(newest)

    def tick():
        # A server may end the answer now and then: that isn't an error, so connect again at once.
        if not connected and (not error or waited + 1 >= RETRY):
            connect()
        elif not connected:
            set_waited(waited + 1)

    every(1, lambda: tick())

    def pause(scrolled: bool):
        set_by_scroll(scrolled)
        set_held(lines)

    def resume():
        set_held(None)
        focus("newest")

    def scrolled(top: float):
        # This box counts up from its bottom: 0 at the newest line, and less than 0 above it.
        if top < -30 and not paused:
            pause(True)
        elif top > -5 and paused and by_scroll:
            set_held(None)

    if error:
        status, dot = f"Connection lost. Trying again in {RETRY - waited}s", "bg-red-500"
    elif paused:
        status, dot = "Paused", "bg-amber-500"
    elif connected and fresh:
        status, dot = "Live", "bg-emerald-500"
    else:
        status, dot = "Connecting…", "bg-zinc-400"

    chart = bars(shown)
    tallest = max([bar["lines"] for bar in chart] + [1])

    return div(
        header(
            h1("Server log", className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"),
            p(
                span(className="mr-2 inline-block size-2 rounded-full ring-3 ring-zinc-950/5 dark:ring-white/10 " + dot, aria_hidden="true"),
                status,
                role="status",
                className="min-w-0 flex-1 text-xs text-zinc-500 dark:text-zinc-400",
            ),
            Button(
                "Resume" if paused else "Pause",
                icon="play" if paused else "pause",
                on_click=lambda: resume() if paused else pause(False),
                variant="secondary",
                size="sm",
            ),
            className="flex items-center gap-3 px-4 pt-4 pb-3 sm:px-5",
        ),
        div(
            [
                div(
                    div(className="rounded-xs bg-red-500", style=f"height:{round(36 * bar['errors'] / tallest)}px"),
                    div(className="rounded-xs bg-zinc-300 dark:bg-zinc-700", style=f"height:{round(36 * (bar['lines'] - bar['errors']) / tallest)}px"),
                    key=bar["ago"],
                    className="flex flex-1 flex-col justify-end gap-px",
                )
                for bar in chart
            ],
            role="img",
            aria_label=f"The last minute: {sum([bar['lines'] for bar in chart])} lines, {sum([bar['errors'] for bar in chart])} of them errors",
            className="flex h-10 items-end gap-0.5 px-4 sm:px-5",
        ),
        div(
            [
                button(
                    span(className="size-1.5 rounded-full " + DOTS[value], aria_hidden="true") if value else None,
                    f"{name} ",
                    span(count(shown, value), className="tabular-nums opacity-65"),
                    key=name,
                    type="button",
                    aria_pressed="true" if level == value else "false",
                    on_click=lambda: set_level(value),
                    className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 ring-inset "
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent "
                    + (
                        "bg-accent text-accent-contrast ring-transparent"
                        if level == value
                        else "text-zinc-700 dark:text-zinc-300 ring-zinc-950/12 dark:ring-white/15 hover:bg-zinc-950/5 dark:hover:bg-white/5"
                    ),
                )
                for name, value in LEVELS
            ],
            div(
                span(Icon("search", size="sm"), className="pointer-events-none absolute top-2 left-2.5 text-zinc-400 dark:text-zinc-500"),
                input(
                    type="search",
                    value=query,
                    on_input=set_query,
                    placeholder="Search",
                    aria_label="Search the log",
                    className="h-8 w-full rounded-lg bg-white dark:bg-zinc-900 pr-3 pl-8 text-base sm:text-xs text-zinc-950 dark:text-zinc-50 ring-1 ring-inset ring-zinc-950/12 "
                    "dark:ring-white/15 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-2 focus:outline-accent",
                ),
                className="relative min-w-40 flex-1",
            ),
            className="flex flex-wrap items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 px-4 py-3 sm:px-5",
        ),
        div(
            # flex-col-reverse starts this box at its newest line and keeps it there as more arrive.
            div(
                div(
                    ul([LogLine(line, key=line["id"]) for line in matches])
                    if matches
                    else p(
                        "Waiting for the first line…" if not shown else "No lines match.",
                        className="px-5 py-12 text-center font-sans text-sm text-zinc-500 dark:text-zinc-400",
                    ),
                    div(id="newest", tabindex="-1", className="h-2 outline-none"),
                ),
                on_scroll=scrolled,
                tabindex="0",
                role="region",
                aria_label="Log lines",
                className="flex h-80 flex-col-reverse overflow-y-auto font-mono text-xs leading-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            ),
            button(
                Icon("chevron-down", size="sm"),
                f"{waiting} new {'line' if waiting == 1 else 'lines'}",
                type="button",
                on_click=resume,
                className="absolute bottom-3 left-1/2 inline-flex h-8 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 text-xs font-medium "
                "text-accent-contrast shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            )
            if paused and waiting > 0
            else None,
            className="relative",
        ),
        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] "
        "ring-1 ring-zinc-950/[0.07] dark:ring-white/10",
    )
