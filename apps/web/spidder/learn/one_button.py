from spidder import component, state, div, p
from spidder.ui import Button


@component
def Clicks():
    count, set_count = state(0)

    return div(
        p(f"Clicks: {count}"),
        Button("Click me", on_click=lambda: set_count(count + 1)),
        className="flex flex-col items-center gap-3",
    )
