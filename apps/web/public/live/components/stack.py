from spidder import component, div, p
from spidder.ui import Button, Stack


@component
def StackDemo():
    return div(
        className="flex flex-col gap-6",
        children=[
            p("horizontal=True, gap=\"sm\"", className="font-mono text-xs text-zinc-500 dark:text-zinc-400"),
            Stack(
                Button("One", variant="secondary"),
                Button("Two", variant="secondary"),
                Button("Three", variant="secondary"),
                horizontal=True,
                gap="sm",
            ),
            p("A column, gap=\"md\" (the default)", className="font-mono text-xs text-zinc-500 dark:text-zinc-400"),
            Stack(
                Button("One", variant="secondary"),
                Button("Two", variant="secondary"),
                Button("Three", variant="secondary"),
            ),
        ],
    )
