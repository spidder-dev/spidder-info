from spidder import component, div
from spidder.ui import Stat

# The top of a shop's dashboard: three numbers, each with its change. For
# refunds, down is good, so a fall shows green.


@component
def StatDemo():
    return div(
        Stat("Revenue, 30 days", "$136,320", change=21.4, since="vs the 30 days before", trend=[4240, 3790, 5410, 4590, 4330, 5120, 4890, 4690, 4440, 5070, 5160, 4260]),
        Stat("Orders", "4,382", change=8.9, since="vs the 30 days before"),
        Stat("Refunds", "$1,920", change=-12.5, since="vs the 30 days before", good="down"),
        className="grid w-full gap-4 sm:grid-cols-3",
    )
