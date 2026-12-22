from spidder import component, state, div, input, ul, li

PEOPLE = ["Linus Torvalds", "Ada Lovelace", "Grace Hopper"]


@component
def PeopleSearch():
    query, set_query = state("")
    PEOPLE.sort()
    return div([
        input(type="search", value=query, on_input=set_query, aria_label="Search people"),
        ul([li(name, key=name) for name in PEOPLE if query.lower() in name.lower()]),
    ])
