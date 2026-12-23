from spidder import component, li, state, strong, ul
from spidder.ui import Page, TextField

PEOPLE = [
    {"name": "Ada Lovelace", "role": "Engineering lead"},
    {"name": "Alan Turing", "role": "Research engineer"},
    {"name": "Grace Hopper", "role": "Compiler engineer"},
    {"name": "Katherine Johnson", "role": "Data analyst"},
    {"name": "Linus Torvalds", "role": "Kernel maintainer"},
    {"name": "Margaret Hamilton", "role": "Engineering manager"},
]


@component
def PageDemo():
    query, set_query = state("")
    found = [x for x in PEOPLE if query.lower() in (x["name"] + " " + x["role"]).lower()]
    # `embedded=True` because this Page is shown inside another page: an app's
    # own page leaves it out, and gets a `main`, an `h1` and the tab's title.
    return Page(
        "Team directory",
        TextField(query, set_query, label="Search", placeholder="Name or role"),
        f"{len(found)} people",
        ul([li(strong(x["name"]), " · ", x["role"], key=x["name"]) for x in found]),
        embedded=True,
    )
