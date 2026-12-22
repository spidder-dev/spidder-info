"""Copy to clipboard: the timer's key read from state."""

from typing import Callable

from spidder import after, component, state, div, span
from spidder.ui import Button


@component
def CopiedFor(seconds: int, on_done: Callable[[], None]):
    after(seconds, lambda: on_done())
    return span(className="hidden")


@component
def CopyButton():
    copies, set_copies = state(0)
    over, set_over = state(0)
    showing = copies != over
    return div(
        children=[
            Button("Copied!" if showing else "Copy", on_click=lambda: set_copies(copies + 1)),
            div(
                children=[
                    # A new key for each copy, so each copy gets a timer of its own: but the key
                    # comes from `copies`, not from `n`, the row's own item.
                    CopiedFor(2, on_done=lambda: set_over(n), key=copies)
                    for n in ([copies] if showing else [])
                ]
            ),
        ]
    )
