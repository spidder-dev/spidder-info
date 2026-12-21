"""Search as you type.

A team directory that narrows while you type. The match is highlighted in
each name and role, a count says how many people are left, and when no one
matches the list says so with a way back. Escape or the clear button empties
the search.
"""

from spidder import component, state, focus, unique_id, button, div, input, label, li, mark, p, span, ul
from spidder.ui import Avatar, Badge, Card, Icon

PEOPLE = [
    {"name": "Ada Lovelace", "role": "Engineering lead", "team": "Platform"},
    {"name": "Alan Turing", "role": "Research engineer", "team": "Research"},
    {"name": "Barbara Liskov", "role": "Staff engineer", "team": "Platform"},
    {"name": "Frances Allen", "role": "Compiler engineer", "team": "Platform"},
    {"name": "Grace Hopper", "role": "Engineering manager", "team": "Tools"},
    {"name": "Hedy Lamarr", "role": "Product designer", "team": "Design"},
    {"name": "John Backus", "role": "Compiler engineer", "team": "Tools"},
    {"name": "Karen Spärck Jones", "role": "Search engineer", "team": "Research"},
    {"name": "Katherine Johnson", "role": "Data analyst", "team": "Growth"},
    {"name": "Radia Perlman", "role": "Network engineer", "team": "Infrastructure"},
]


def at(text: str, query: str) -> int:
    """Where the query starts in the text, ignoring case, or -1."""
    return text.lower().find(query.lower())


@component
def Highlight(text: str, query: str):
    """The text, with the first match of the query marked."""
    start = at(text, query) if query else -1
    end = start + len(query)
    return span(
        children=[
            span(text[:start] if start >= 0 else text),
            mark(text[start:end], className="rounded-sm bg-amber-200/70 text-inherit") if start >= 0 else None,
            span(text[end:]) if start >= 0 else None,
        ]
    )


@component
def Person(person: dict, query: str):
    return li(
        className="flex items-center gap-3 py-3",
        children=[
            Avatar(person["name"], size="sm"),
            div(
                className="min-w-0 flex-1",
                children=[
                    p(Highlight(person["name"], query), className="truncate text-sm font-medium text-zinc-900"),
                    p(Highlight(person["role"], query), className="truncate text-xs text-zinc-500"),
                ],
            ),
            Badge(person["team"]),
        ],
    )


@component
def PeopleSearch():
    query, set_query = state("")
    box = unique_id("search")
    wanted = query.strip()
    found = [person for person in PEOPLE if at(person["name"], wanted) >= 0 or at(person["role"], wanted) >= 0]

    def clear():
        set_query("")
        focus(box)

    return Card(
        title="Team directory",
        description="Search by name or role.",
        className="w-full max-w-md",
        children=[
            div(
                className="flex flex-col gap-1.5",
                children=[
                    label("Search people", for_=box, className="text-sm font-medium text-zinc-800"),
                    div(
                        className="relative flex items-center",
                        children=[
                            span(className="pointer-events-none absolute left-3 text-zinc-400", children=[Icon("search")]),
                            input(
                                id=box,
                                type="search",
                                value=query,
                                on_input=set_query,
                                on_keydown=lambda key: clear() if key == "Escape" else None,
                                placeholder="Try “engineer” or “grace”",
                                autocomplete="off",
                                spellcheck="false",
                                className="h-10 w-full rounded-lg bg-white pr-10 pl-9.5 text-sm text-zinc-950 "
                                "shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset ring-zinc-950/12 transition "
                                "duration-150 placeholder:text-zinc-500 hover:ring-zinc-950/20 focus:outline-4 "
                                "focus:outline-offset-0 focus:outline-accent/10 focus:ring-accent forced-colors:border "
                                "[&::-webkit-search-cancel-button]:appearance-none",
                            ),
                            button(
                                type="button",
                                aria_label="Clear search",
                                on_click=clear,
                                className="absolute right-1.5 flex size-7 items-center justify-center rounded-md "
                                "text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-3 "
                                "focus-visible:outline-offset-2 focus-visible:outline-accent/50",
                                children=[Icon("x", size="sm")],
                            )
                            if query
                            else None,
                        ],
                    ),
                ],
            ),
            # Read out when it changes, so a screen reader hears how many are left without leaving the box.
            p(
                f"{len(found)} of {len(PEOPLE)} people" if wanted else f"{len(PEOPLE)} people",
                aria_live="polite",
                className="-mb-3 text-xs font-medium text-zinc-500",
            ),
            ul(
                className="divide-y divide-zinc-100 border-t border-zinc-100",
                children=[Person(person, wanted, key=person["name"]) for person in found],
            )
            if found
            else div(
                className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-200 px-6 py-10 text-center",
                children=[
                    p(f"No one matches “{wanted}”.", className="text-sm font-medium text-zinc-900"),
                    p("Check the spelling, or search for part of a name.", className="text-sm text-zinc-500"),
                    button(
                        "Clear search",
                        type="button",
                        on_click=clear,
                        className="text-sm font-medium text-accent-ink underline-offset-4 hover:underline "
                        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50",
                    ),
                ],
            ),
        ],
    )
