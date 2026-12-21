from spidder import component, state, p
from spidder.ui import Button


@component
def SignupForm():
    done, set_done = state(False)
    if done:
        return p("Welcome aboard!")
    return Button("Create account", on_click=lambda: set_done(True))
