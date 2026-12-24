from spidder import component, div, p, theme
from spidder.ui import ThemeToggle


@component
def ThemeToggleDemo():
    return div(
        className="flex items-center gap-3",
        children=[
            ThemeToggle(),
            p(
                f"This page is {theme()}. Every component on it changes with it.",
                className="text-sm text-zinc-500 dark:text-zinc-400",
            ),
        ],
    )
