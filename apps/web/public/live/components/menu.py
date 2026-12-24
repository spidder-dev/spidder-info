from spidder import component, state, div, p
from spidder.ui import Menu

ITEMS = [
    {"label": "Edit", "icon": "edit", "shortcut": "E"},
    {"label": "Duplicate", "icon": "copy", "shortcut": "D"},
    {"label": "Download", "icon": "download"},
    {"label": "Delete", "icon": "trash", "danger": True},
]


@component
def MenuDemo():
    picked, set_picked = state("")

    return div(
        className="flex h-72 flex-col items-center gap-3",
        children=[
            Menu("Actions", ITEMS, on_select=set_picked),
            p(
                f"You picked {picked}." if picked else "Open it, then try the arrow keys.",
                className="text-sm text-zinc-500 dark:text-zinc-400",
            ),
        ],
    )
