from spidder import component
from spidder.ui import Histogram

# How the last 30 days' revenue is spread: how many days fell in each $250 step.
DAYS = [
    {"day": day, "revenue": revenue}
    for day, revenue in zip(
        [f"Nov {d}" for d in range(22, 31)] + [f"Dec {d}" for d in range(1, 22)],
        [4240, 3790, 3770, 3770, 3960, 5410, 4590, 4340, 4590, 3950, 4330, 4360, 4600, 5120, 4890,
         4150, 4200, 4230, 4260, 4690, 4880, 4890, 4440, 4400, 4590, 4520, 4670, 5070, 5160, 4260],
    )
]


@component
def HistogramDemo():
    return Histogram(DAYS, value="revenue", step=250, start=3500, items="days", label="Days by revenue", prefix="$", height=200)
