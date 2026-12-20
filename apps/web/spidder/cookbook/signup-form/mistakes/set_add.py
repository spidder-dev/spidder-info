from spidder import component, state, div
from spidder.ui import TextField


@component
def SignupForm():
    name, set_name = state("")
    left, set_left = state(set())

    return div(
        on_focusout=lambda: left.add("name"),
        children=[TextField(name, on_input=set_name, label="Full name", error="Enter your name." if "name" in left else "")],
    )
