from spidder import component, div, p, state, theme
from spidder.ui import Badge, Button, Card, Switch, ThemeToggle

# The toggle where an app puts it, in the header, over a card of settings.
# It turns the whole page dark, so the site shows this one as a page of its
# own, in a frame.


@component
def ThemeToggleDemo():
    replies, set_replies = state(True)
    return div(
        div(
            p("Acme", className="font-semibold text-zinc-950 dark:text-zinc-50"),
            ThemeToggle(),
            className="flex items-center justify-between",
        ),
        Card(
            "Notifications",
            Switch(replies, set_replies, label="Email me when someone replies"),
            div(
                Badge("Saved", tone="green", dot=True),
                Button("Done", size="sm"),
                className="flex items-center justify-between",
            ),
            description=f"This page is {theme()}.",
        ),
        className="flex w-80 max-w-full flex-col gap-3",
    )
