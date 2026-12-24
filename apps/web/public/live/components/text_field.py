from spidder import component, state, div, p, focus
from spidder.ui import Button, TextField


@component
def TextFieldDemo():
    name, set_name = state("")
    email, set_email = state("")
    left_email, set_left_email = state(False)
    query, set_query = state("")
    invalid = "@" not in email

    return div(
        className="flex w-[22rem] max-w-full flex-col gap-4",
        children=[
            TextField(name, on_input=set_name, label="Name", placeholder="Ada Lovelace", autocomplete="name"),
            TextField(
                email,
                on_input=set_email,
                label="Email",
                type="email",
                icon="mail",
                hint="We never share it.",
                error="That doesn't look like an email address." if left_email and invalid else "",
                id="preview-email",
                autocomplete="email",
                on_blur=lambda: set_left_email(True),
            ),
            TextField(query, on_input=set_query, placeholder="Search", icon="search", autocomplete="off"),
            div(
                className="flex items-center justify-between gap-3",
                children=[
                    p(f"Hello, {name}!" if name else "Type your name.", className="text-sm text-zinc-500 dark:text-zinc-400"),
                    Button(
                        "Continue",
                        on_click=lambda: (set_left_email(True), focus("preview-email") if invalid else None),
                    ),
                ],
            ),
        ],
    )
