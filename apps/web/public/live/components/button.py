from spidder import component, state, div, p, focus
from spidder.ui import Button, Stack


@component
def ButtonDemo():
    clicks, set_clicks = state(0)
    saving, set_saving = state(False)

    return div(
        className="flex flex-col items-center gap-5",
        children=[
            Stack(
                horizontal=True,
                gap="sm",
                children=[
                    Button("Primary", on_click=lambda: set_clicks(clicks + 1)),
                    Button("Secondary", variant="secondary", on_click=lambda: set_clicks(clicks + 1)),
                    Button("Soft", variant="soft", on_click=lambda: set_clicks(clicks + 1)),
                    Button("Danger", variant="danger", on_click=lambda: set_clicks(clicks + 1)),
                    Button("Ghost", variant="ghost", on_click=lambda: set_clicks(clicks + 1)),
                    Button("Beam", variant="beam", on_click=lambda: set_clicks(clicks + 1)),
                ],
            ),
            Stack(
                horizontal=True,
                gap="sm",
                children=[
                    Button("New project", icon="plus", on_click=lambda: set_clicks(clicks + 1)),
                    Button("Export", variant="secondary", icon="download"),
                    Button("Next", variant="secondary", end_icon="arrow-right"),
                    Button("Save", icon="check", loading=saving, on_click=lambda: set_saving(True), id="preview-save"),
                    # Reset goes away when it's pressed, so it hands the keyboard back to Save.
                    Button("Reset", variant="ghost", on_click=lambda: (set_saving(False), focus("preview-save")))
                    if saving
                    else None,
                ],
            ),
            Stack(
                horizontal=True,
                gap="sm",
                children=[
                    Button("Small", size="sm"),
                    Button("Medium"),
                    Button("Large", size="lg"),
                    Button("Disabled", disabled=True),
                ],
            ),
            p(f"Clicks: {clicks}", className="text-sm text-zinc-500 dark:text-zinc-400"),
        ],
    )
