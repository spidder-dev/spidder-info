from spidder import component, state, div
from spidder.ui import TextField

SAVED = {"name": "Orbit Labs", "slug": "orbit-labs"}


@component
def Settings():
    draft, set_draft = state(SAVED)

    def change(key: str, value):
        draft[key] = value
        set_draft(draft)

    return div(children=[
        TextField(draft["name"], on_input=lambda text: change("name", text), label="Workspace name"),
    ])
