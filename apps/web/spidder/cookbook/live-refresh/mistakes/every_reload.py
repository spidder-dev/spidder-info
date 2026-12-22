from spidder import component, every, fetch, div, p


@component
def Status():
    status, loading, error, reload = fetch("/api/status")
    every(30, reload)
    return div(children=[p(f"{len(status['services'])} services" if status else "Loading…")])
