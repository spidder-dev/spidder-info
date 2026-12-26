import api

from spidder import component, fetch, li, ul


@component
def StockRoom():
    data, loading, error = fetch(api.list_products_url())
    return ul([li(one["name"], key=one["id"]) for one in data or []])
