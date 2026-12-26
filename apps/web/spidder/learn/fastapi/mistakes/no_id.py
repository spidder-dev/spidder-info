from spidder import button, component, post

from api import borrow_book_url


@component
def Borrow():
    borrow, borrowing, error = post(borrow_book_url())
    return button("Borrow", on_click=borrow)
