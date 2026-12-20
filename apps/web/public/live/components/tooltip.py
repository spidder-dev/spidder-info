from spidder import component, state, button, div, p
from spidder.ui import Icon, Tooltip

TOOL = (
    "grid size-9 place-items-center rounded-lg text-zinc-600 transition hover:bg-zinc-950/5 "
    "hover:text-zinc-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50"
)


@component
def TooltipDemo():
    done, set_done = state("")

    return div(
        className="flex flex-col items-center gap-14 py-8",
        children=[
            div(
                className="flex items-center gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-zinc-950/[0.07]",
                children=[
                    Tooltip(
                        "Edit",
                        shortcut="E",
                        children=[button(Icon("edit"), aria_label="Edit", on_click=lambda: set_done("Editing"), className=TOOL)],
                    ),
                    Tooltip(
                        "Copy link",
                        shortcut="⌘C",
                        children=[button(Icon("copy"), aria_label="Copy link", on_click=lambda: set_done("Link copied"), className=TOOL)],
                    ),
                    Tooltip(
                        "Download",
                        children=[button(Icon("download"), aria_label="Download", on_click=lambda: set_done("Downloading"), className=TOOL)],
                    ),
                    Tooltip(
                        "Move to bin",
                        shortcut="⌫",
                        children=[button(Icon("trash"), aria_label="Move to bin", on_click=lambda: set_done("Moved to bin"), className=TOOL)],
                    ),
                ],
            ),
            div(
                className="flex flex-wrap items-center justify-center gap-3",
                children=[
                    Tooltip(
                        "Shown on the left",
                        side="left",
                        variant="light",
                        children=[button(Icon("chevron-left"), aria_label="Left", className=TOOL)],
                    ),
                    Tooltip(
                        "Light, below",
                        side="bottom",
                        variant="light",
                        children=[button(Icon("chevron-down"), aria_label="Below", className=TOOL)],
                    ),
                    Tooltip(
                        "Shown on the right",
                        side="right",
                        variant="light",
                        children=[button(Icon("chevron-right"), aria_label="Right", className=TOOL)],
                    ),
                ],
            ),
            p(done if done else "Hover or Tab to a button.", className="text-sm text-zinc-500"),
        ],
    )
