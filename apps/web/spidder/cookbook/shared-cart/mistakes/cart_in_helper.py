from spidder import a, component, state

cart, set_cart = state([])


def count() -> int:
    return sum(line["qty"] for line in cart)


@component
def CartLink():
    return a(f"Cart ({count()})", href="/cart")
