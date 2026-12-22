from spidder import component, fetch, Router, h1, p


@component
def Product(id: str):
    product, loading, error, reload = fetch(f"/api/products/{id}")
    return h1(product["name"]) if product else p("Loading…")


@component
def Shop():
    return Router({"/products/<product_id>": Product})
