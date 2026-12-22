from spidder import component, state, div
from spidder.ui import Button, Stack, Toast


@component
def ToastDemo():
    message, set_message = state("")
    title, set_title = state("")
    tone, set_tone = state("info")

    return div(
        children=[
            Stack(
                horizontal=True,
                gap="sm",
                children=[
                    Button(
                        "Info",
                        variant="secondary",
                        on_click=lambda: (set_tone("info"), set_title(""), set_message("Link copied")),
                    ),
                    Button(
                        "Success",
                        variant="secondary",
                        on_click=lambda: (set_tone("success"), set_title("Saved"), set_message("Your changes are live.")),
                    ),
                    Button(
                        "Error",
                        variant="secondary",
                        on_click=lambda: (set_tone("error"), set_title("Could not save"), set_message("Check your connection.")),
                    ),
                ],
            ),
            Toast(message, on_close=lambda: set_message(""), tone=tone, title=title) if message else None,
        ],
    )
