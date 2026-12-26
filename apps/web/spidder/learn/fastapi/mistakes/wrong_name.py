from spidder import component, fetch, p

from api import Book, list_book_url


@component
def Library():
    data, loading, error, reload = fetch(list_book_url())
    books: list[Book] | None = data
    return p(f"{len(books or [])} books")
