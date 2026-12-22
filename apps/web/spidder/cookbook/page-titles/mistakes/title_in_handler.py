from spidder import component, page_title, state
from spidder.ui import Button


@component
def Inbox():
    unread, set_unread = state(2)

    def read_all():
        set_unread(0)
        page_title("Inbox · Relay")

    return Button("Mark all as read", on_click=read_all)
