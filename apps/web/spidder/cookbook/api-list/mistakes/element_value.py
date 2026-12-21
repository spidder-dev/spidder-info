from spidder import component, fetch, p, ul, li
from spidder.ui import Card


@component
def Orders():
    orders, loading, error, reload = fetch("/api/orders")
    if loading:
        body = p("Loading…")
    else:
        body = ul([li(order["customer"], key=order["id"]) for order in orders])
    return Card(title="Recent orders", children=[body])
