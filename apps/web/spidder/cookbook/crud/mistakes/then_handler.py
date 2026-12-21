from spidder import component, state, fetch, post, form
from spidder.ui import Button, TextField


@component
def Contacts():
    contacts, loading, error, reload = fetch("/api/contacts")
    name, set_name = state("")

    def added(contact):
        set_name("")
        reload()

    create, creating, create_error = post("/api/contacts", then=added)
    return form(
        on_submit=lambda: create({"name": name}),
        children=[TextField(name, on_input=set_name, label="Name"), Button("Add", type="submit")],
    )
