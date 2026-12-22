from spidder import component, state, div, h2
from spidder.ui import Button


@component
def NewWorkspace():
    step, set_step = state(1)

    def go(to):
        set_step(to)

    return div(
        children=[
            h2(["Name your workspace", "Pick a plan", "Check and create"][step]),
            Button("Back", on_click=go(step - 1), variant="ghost"),
            Button("Next", on_click=lambda: go(step + 1)),
        ]
    )
