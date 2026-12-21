from spidder import button, component, put, state


@component
def Note():
    text, set_text = state("hi")

    def save():
        send, saving, error = put("/api/note")
        send({"text": text})

    return button("Save", on_click=save)
