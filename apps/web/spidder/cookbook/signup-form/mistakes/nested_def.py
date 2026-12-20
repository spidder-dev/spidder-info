from spidder import component, state, form
from spidder.ui import Button


@component
def SignupForm():
    tried, set_tried = state(False)
    done, set_done = state(False)

    def submit():
        set_tried(True)
        set_done(True)

    return form(on_submit=submit, children=[Button("Create account", type="submit")])
