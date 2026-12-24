from spidder import component
from spidder.ui import ScatterChart

# Each of the last 30 days as a dot: its orders across, its revenue up. The
# orders are made up, from each day's revenue and an average order of $27 to $36.
DAYS = [
    {"day": day, "revenue": revenue}
    for day, revenue in zip(
        [f"Nov {d}" for d in range(22, 31)] + [f"Dec {d}" for d in range(1, 22)],
        [4240, 3790, 3770, 3770, 3960, 5410, 4590, 4340, 4590, 3950, 4330, 4360, 4600, 5120, 4890,
         4150, 4200, 4230, 4260, 4690, 4880, 4890, 4440, 4400, 4590, 4520, 4670, 5070, 5160, 4260],
    )
]
AVERAGE = [33.1, 27.9, 31.4, 29.0, 34.2, 35.6, 30.1, 28.7, 33.9, 27.4, 32.8, 29.6, 35.2, 33.0, 30.4,
           28.2, 33.6, 30.9, 27.8, 34.5, 31.2, 29.4, 34.8, 30.0, 32.7, 28.9, 35.0, 31.8, 33.4, 29.1]
ORDERS = [{"day": day["day"], "orders": round(day["revenue"] / AVERAGE[i]), "revenue": day["revenue"]} for i, day in enumerate(DAYS)]


@component
def ScatterChartDemo():
    return ScatterChart(ORDERS, x="orders", y="revenue", name="day", label="Orders against revenue", prefix="$")
