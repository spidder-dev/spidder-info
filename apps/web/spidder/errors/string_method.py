from spidder import component, state, input


@component
def Search():
    text, set_text = state("")
    return input(value=text, on_input=lambda t: set_text(t.expandtabs(4)))
