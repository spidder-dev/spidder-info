from spidder import component, div, span
from spidder.ui import Icon

NAMES = [
    "check", "x", "plus", "minus", "chevron-down", "chevron-up", "chevron-left", "chevron-right",
    "chevrons-up-down", "arrow-right", "info", "success", "warning", "error", "search", "mail",
    "user", "users", "settings", "home", "folder", "chart", "help", "log-out", "panel-left", "trending-up",
    "trending-down", "clock", "edit", "copy", "trash", "download", "more", "calendar", "play", "pause",
    "volume", "volume-off", "external-link", "eye", "eye-off", "menu", "bell",
]


@component
def IconDemo():
    return div(
        className="grid w-[34rem] max-w-full grid-cols-4 gap-2 sm:grid-cols-6",
        children=[
            div(
                key=name,
                className="flex flex-col items-center gap-2 rounded-lg bg-white dark:bg-zinc-900 px-1 py-3 text-zinc-700 dark:text-zinc-300 "
                "ring-1 ring-zinc-950/5 dark:ring-white/10",
                children=[Icon(name, size="lg"), span(name, className="text-[11px] text-zinc-500 dark:text-zinc-400")],
            )
            for name in NAMES
        ],
    )
