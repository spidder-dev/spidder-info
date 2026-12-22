from spidder import component, location, navigate, div, p

STATES = ["open", "closed", "all"]


@component
def Issues():
    _, query = location()
    if query.get("state", "open") not in STATES:
        navigate("/")
    return div(children=[p(f"Showing {query.get('state', 'open')} issues")])
