from spidder import component, fetch, ul, li


@component
def Orders():
    orders = fetch("/api/orders")
    return ul([li(order["customer"], key=order["id"]) for order in orders])
