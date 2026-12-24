from spidder import component, div
from spidder.ui import Heatmap

# The last 30 days' revenue as a calendar, and a week's orders by hour: the
# hours made up, busier in the evening and at the weekend.
REVENUE = [4240, 3790, 3770, 3770, 3960, 5410, 4590, 4340, 4590, 3950, 4330, 4360, 4600, 5120, 4890,
           4150, 4200, 4230, 4260, 4690, 4880, 4890, 4440, 4400, 4590, 4520, 4670, 5070, 5160, 4260]
# Nov 22 to Dec 21, as ISO dates: a calendar column per week, Monday first.
DAYS = [
    {"day": f"2026-11-{22 + i:02d}" if i < 9 else f"2026-12-{i - 8:02d}", "revenue": revenue}
    for i, revenue in enumerate(REVENUE)
]
HOURS = [
    {"weekday": weekday, "hour": f"{hour}:00", "orders": 4 + (hour - 8) * 2 + (6 if hour >= 18 else 0) + (5 if w >= 4 else 0) + (w * 3 + hour) % 5}
    for w, weekday in enumerate(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    for hour in range(8, 22)
]


@component
def HeatmapDemo():
    return div(
        Heatmap(DAYS, date="day", value="revenue", label="Revenue per day", prefix="$"),
        Heatmap(HOURS, x="hour", y="weekday", value="orders", label="Orders by hour and weekday"),
        className="grid w-full gap-8 sm:grid-cols-2",
    )
