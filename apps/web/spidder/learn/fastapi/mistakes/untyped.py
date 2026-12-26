from spidder import component, div, fetch, p

from api import list_books_url


@component
def Library():
    data, loading, error, reload = fetch(list_books_url())
    return div([p(book["titel"], key=book["id"]) for book in data or []])
