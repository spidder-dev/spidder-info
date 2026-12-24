from spidder import component, state, div, p
from spidder.ui import Avatar, Button, Skeleton


@component
def SkeletonDemo():
    loaded, set_loaded = state(False)

    return div(
        className="flex w-[22rem] max-w-full flex-col gap-5",
        children=[
            div(
                className="flex items-center gap-3",
                children=[
                    Avatar("Ada Lovelace") if loaded else Skeleton("2.25rem", "2.25rem", round=True),
                    div(
                        className="flex flex-1 flex-col gap-2",
                        children=[
                            p("Ada Lovelace", className="text-sm font-medium text-zinc-900 dark:text-zinc-100") if loaded else Skeleton("45%"),
                            p("Wrote the first program", className="text-sm text-zinc-500 dark:text-zinc-400") if loaded else Skeleton("75%", "0.75rem"),
                        ],
                    ),
                ],
            ),
            Button("Show placeholders" if loaded else "Load", variant="secondary", size="sm", on_click=lambda: set_loaded(not loaded)),
        ],
    )
