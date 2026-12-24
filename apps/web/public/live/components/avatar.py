from spidder import component, div, span
from spidder.ui import Avatar, Stack

TEAM = ["Ada Lovelace", "Grace Hopper", "Linus Torvalds", "Margaret Hamilton", "Alan Turing", "Katherine Johnson"]


@component
def AvatarDemo():
    return div(
        className="flex flex-col items-center gap-6",
        children=[
            Stack(
                horizontal=True,
                gap="sm",
                children=[Avatar("Ada Lovelace", size="sm"), Avatar("Ada Lovelace"), Avatar("Ada Lovelace", size="lg")],
            ),
            div(
                className="flex flex-col gap-2.5",
                children=[
                    div(
                        key=name,
                        className="flex items-center gap-3",
                        children=[Avatar(name, size="sm"), span(name, className="text-sm text-zinc-700 dark:text-zinc-300")],
                    )
                    for name in TEAM
                ],
            ),
        ],
    )
