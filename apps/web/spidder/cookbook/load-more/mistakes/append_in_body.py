from spidder import component, fetch, state, button, div, li, ul


@component
def Activity():
    events, set_events = state([])
    page, set_page = state(1)
    answer, loading, error, reload = fetch(f"/api/activity?page={page}")
    if answer:
        set_events(events + answer["items"])
    return div([
        ul([li(event["what"], key=event["id"]) for event in events]),
        button("Load more", on_click=lambda: set_page(page + 1)),
    ])
