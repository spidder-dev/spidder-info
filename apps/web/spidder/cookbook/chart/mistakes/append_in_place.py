"""A chart from your data: a point added to the list in place."""

from spidder import component, state, div
from spidder.ui import Button, LineChart


@component
def Sales():
    days, set_days = state([{"day": "Mon", "revenue": 4200}, {"day": "Tue", "revenue": 4590}, {"day": "Wed", "revenue": 4520}])

    def add_day():
        # The same list, changed: nothing new for the chart to be drawn from.
        days.append({"day": "Thu", "revenue": 4670})
        set_days(days)

    return div(
        LineChart(days, x="day", y="revenue", label="Revenue", prefix="$"),
        Button("Add Thursday", on_click=add_day),
    )
