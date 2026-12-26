from typing import Callable

from spidder import button, component, div, fetch, form, input, li, p, post, span, state, ul

from api import Book, NewBook, add_book_url, borrow_book_url, list_books_url

BOX = "min-w-0 flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-zinc-500"


@component
def BookRow(book: Book, on_changed: Callable[[], None]):
    borrow, borrowing, error = post(borrow_book_url(book["id"]), then=on_changed)

    return li(
        div(
            p(book["title"], className="text-sm font-medium text-white"),
            p(book["author"], className="text-xs text-zinc-400"),
            className="flex-1",
        ),
        p(error, role="alert", className="text-xs text-red-400") if error else None,
        span(
            f"{book['copies']} left",
            className="text-xs " + ("text-amber-300" if book["copies"] == 0 else "text-zinc-300"),
        ),
        button(
            "Borrow",
            on_click=borrow,
            disabled=borrowing,
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white disabled:opacity-40",
        ),
        className="flex items-center gap-3 py-2.5",
    )


@component
def AddBook(on_added: Callable[[], None]):
    title, set_title = state("")
    author, set_author = state("")
    add, adding, error = post(add_book_url(), then=lambda added: (set_title(""), set_author(""), on_added()))

    def submit():
        new: NewBook = {"title": title, "author": author}
        add(new)

    return form(
        div(
            input(value=title, on_input=set_title, placeholder="Title", aria_label="Title", className=BOX),
            input(value=author, on_input=set_author, placeholder="Author", aria_label="Author", className=BOX),
            button("Add", type="submit", disabled=adding, className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-40"),
            className="flex gap-2",
        ),
        p(error, role="alert", className="text-sm text-red-400") if error else None,
        on_submit=submit,
        className="flex flex-col gap-2",
    )


@component
def Library():
    search, set_search = state("")
    data, loading, error, reload = fetch(list_books_url(search=search))
    books: list[Book] | None = data

    return div(
        input(value=search, on_input=set_search, placeholder="Find a book", aria_label="Find a book", className=BOX),
        ul(
            [BookRow(book, on_changed=reload, key=book["id"]) for book in books],
            className="divide-y divide-white/10",
        )
        if books
        else p(error or ("Loading…" if loading else "No books found."), className="text-sm text-zinc-400"),
        AddBook(on_added=reload),
        className="flex w-[28rem] max-w-full flex-col gap-4",
    )
