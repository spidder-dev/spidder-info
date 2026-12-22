from spidder import component, state
from spidder.ui import Button

cart, set_cart = state([])


@component
def AddButton(id: str):
    return Button("Add", on_click=lambda: cart.append({"id": id, "qty": 1}))
