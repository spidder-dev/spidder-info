from spidder import component, fetch, post, div, ul, li
from spidder.ui import Button


@component
def Contacts():
    contacts, loading, error, reload = fetch("/api/contacts")

    def added(contact):
        contacts.append(contact)

    create, creating, create_error = post("/api/contacts", then=lambda contact: added(contact))
    return div([
        Button("Add Ada", on_click=lambda: create({"name": "Ada", "email": "ada@example.com"})),
        ul([li(contact["name"], key=contact["id"]) for contact in contacts or []]),
    ])
