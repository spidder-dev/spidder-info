from typing import Callable

from spidder import after, component, div, p
from spidder.ui import Button


@component
def UndoBar(name: str, on_undo: Callable[[], None], on_done: Callable[[], None]):
    after(5, on_done())
    return div(p(f"Deleted {name}"), Button("Undo", on_click=on_undo), role="status")
