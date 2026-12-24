from spidder import component, state, div, p, span
from spidder.ui import TextField, VirtualList

FIRST = ["Ada", "Grace", "Alan", "Katherine", "Linus", "Margaret", "Barbara", "Dennis", "Radia", "Tim"]
LAST = ["Lovelace", "Hopper", "Turing", "Johnson", "Torvalds", "Hamilton", "Liskov", "Ritchie", "Perlman", "Berners-Lee"]
ROLES = ["Engineer", "Designer", "Researcher", "Product manager", "Data analyst"]

# 5,000 people: a list a plain loop would build in full.
PEOPLE = [
    {"id": n, "name": f"{FIRST[n % 10]} {LAST[(n // 10) % 10]} {n // 100 + 1}", "role": ROLES[n % 5]}
    for n in range(5000)
]


@component
def VirtualListDemo():
    query, set_query = state("")
    q = query.lower()
    found = [person for person in PEOPLE if q in person["name"].lower() or q in person["role"].lower()]
    return div(
        className="flex w-[30rem] max-w-full flex-col gap-3",
        children=[
            TextField(label="Search", value=query, on_input=set_query, placeholder="Name or role"),
            p(f"{len(found)} of {len(PEOPLE)} people, only the rows in view built", className="text-sm text-zinc-500 dark:text-zinc-400"),
            VirtualList(
                found,
                id_field="id",
                label="Team",
                height=320,
                empty="Nobody matches",
                row=lambda person: div(
                    className="flex w-full items-baseline justify-between gap-3",
                    children=[
                        span(person["name"], className="truncate font-medium text-zinc-950 dark:text-zinc-50"),
                        span(person["role"], className="shrink-0 text-zinc-500 dark:text-zinc-400"),
                    ],
                ),
            ),
        ],
    )
