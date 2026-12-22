"""Copy to clipboard: the timer's list chosen with if/else."""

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
            # One timer while "Copied!" shows, none after: a whole list picked with if/else.
            div(children=[CopiedFor(2, on_done=lambda: set_over(copies), key=copies)] if showing else []),
        ]
    )
