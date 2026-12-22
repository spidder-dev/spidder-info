from spidder import component, state, div, input, ul, li

PEOPLE = ["Ada Lovelace", "Grace Hopper", "Linus Torvalds"]


@component
def PeopleSearch():
    query, set_query = state("")
    return div([
        input(type="search", value=query, on_input=set_query(query), aria_label="Search people"),
        ul([li(name, key=name) for name in PEOPLE if query.lower() in name.lower()]),
    ])
