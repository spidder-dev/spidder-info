from spidder import component, div, state
from spidder.ui import Stat, Tabs

SALES = {"Europe": 543900, "Americas": 406200, "Asia": 236200}


@component
def Dashboard():
    region, set_region = state("Europe")
    total, set_total = state(0)
    set_total(SALES[region])
    return div(
        Tabs(list(SALES), region, set_region, Stat("Sales", f"${total:,}")),
    )
