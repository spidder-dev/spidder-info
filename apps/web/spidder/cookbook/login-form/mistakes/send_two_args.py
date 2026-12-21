from spidder import component, state, post, form
from spidder.ui import Button, TextField


@component
def Login():
    email, set_email = state("")
    password, set_password = state("")
    send, signing_in, error = post("/api/login")

    def submit():
        send(email, password)

    return form(
        on_submit=submit,
        children=[
            TextField(email, on_input=set_email, label="Email"),
            TextField(password, on_input=set_password, label="Password", type="password"),
            Button("Sign in", type="submit"),
        ],
    )
