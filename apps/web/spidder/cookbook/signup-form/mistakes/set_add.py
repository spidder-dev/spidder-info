from spidder import component, state
from spidder.ui import TextField


@component
def SignupForm():
    name, set_name = state("")
    left, set_left = state(set())

    return TextField(
        name, on_input=set_name, label="Full name",
        error="Enter your name." if "name" in left else "",
        on_blur=lambda: left.add("name"),
    )
