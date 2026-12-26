from spidder import component, div, fetch, p

from api import Book, list_books_url


@component
def Library():
    data, loading, error, reload = fetch(list_books_url())
    books: list[Book] | None = data
    return div([p(book["titel"], key=book["id"]) for book in books or []])
