from spidder import component, state, div, p
from spidder.ui import Button, TextField


@component
def NewWorkspace():
    step, set_step = state(0)
    name, set_name = state("")

    fields = TextField(name, on_input=set_name, label="Workspace name") if step == 0 else p("Pick a plan")

    return div(children=[fields, Button("Next", on_click=lambda: set_step(step + 1))])
