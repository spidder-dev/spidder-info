from spidder import component, div, h1, p, state
from spidder.ui import Button

PRICE = 20


@component
def Cart():
    count, set_count = state(0)
    total = count * PRICE

    return div["grid justify-items-start gap-3 p-8"](
        h1["text-2xl font-semibold"]("Your cart"),
        p(f"{count} lamps, ${total}"),
        div["flex gap-2"](
            Button("Add a lamp", on_click=lambda: set_count(count + 1)),
            Button("Clear", variant="secondary", disabled=count == 0, on_click=lambda: set_count(0)),
        ),
    )
