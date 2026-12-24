from spidder import component, state, button, div, p
from spidder.ui import Icon, Tooltip

TOOL = (
    "grid size-9 place-items-center rounded-lg text-zinc-600 dark:text-zinc-400 transition hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] "
    "hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50"
)


@component
def TooltipDemo():
    done, set_done = state("")

    return div(
        className="flex flex-col items-center gap-14 py-8",
        children=[
            div(
                className="flex items-center gap-1 rounded-xl bg-white dark:bg-zinc-900 p-1 shadow-sm ring-1 ring-zinc-950/[0.07] dark:ring-white/10",
                children=[
                    Tooltip(
                        "Edit",
                        button(Icon("edit"), aria_label="Edit", on_click=lambda: set_done("Editing"), className=TOOL),
                        shortcut="E",
                    ),
                    Tooltip(
                        "Copy link",
                        button(Icon("copy"), aria_label="Copy link", on_click=lambda: set_done("Link copied"), className=TOOL),
                        shortcut="⌘C",
                    ),
                    Tooltip(
                        "Download",
                        button(Icon("download"), aria_label="Download", on_click=lambda: set_done("Downloading"), className=TOOL),
                    ),
                    Tooltip(
                        "Move to bin",
                        button(Icon("trash"), aria_label="Move to bin", on_click=lambda: set_done("Moved to bin"), className=TOOL),
                        shortcut="⌫",
                    ),
                ],
            ),
            div(
                className="flex flex-wrap items-center justify-center gap-3",
                children=[
                    Tooltip(
                        "Shown on the left",
                        button(Icon("chevron-left"), aria_label="Left", className=TOOL),
                        side="left",
                        variant="light",
                    ),
                    Tooltip(
                        "Light, below",
                        button(Icon("chevron-down"), aria_label="Below", className=TOOL),
                        side="bottom",
                        variant="light",
                    ),
                    Tooltip(
                        "Shown on the right",
                        button(Icon("chevron-right"), aria_label="Right", className=TOOL),
                        side="right",
                        variant="light",
                    ),
                ],
            ),
            p(done if done else "Hover or Tab to a button.", className="text-sm text-zinc-500 dark:text-zinc-400"),
        ],
    )
