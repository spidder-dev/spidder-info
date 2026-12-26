from spidder import component, fetch, p

import api


@component
def Library():
    data, loading, error, reload = fetch(api.list_books_url())
    return p(error or "Loaded")
