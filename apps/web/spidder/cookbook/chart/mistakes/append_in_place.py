"""A chart from your data: a point added to the list in place."""

from spidder import component, js, state, div
from spidder.ui import Button


@js("https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@eafa55e54820e2bc18e3065742016f71bdf5a37d/apps/web/spidder/cookbook/chart/chart.js", name="drawChart")
def draw_chart(element, labels: list, current: list, previous: list, kind: str): ...


@component
def Sales():
    labels, set_labels = state(["Mon", "Tue", "Wed"])
    values, set_values = state([4200, 4590, 4520])

    def add_day():
        # The same lists, changed: nothing new for the chart to be drawn from.
        labels.append("Thu")
        values.append(4670)
        set_labels(labels)
        set_values(values)

    return div(
        children=[
            div(className="h-64", use=lambda element: draw_chart(element, labels, values, [], "line")),
            Button("Add Thursday", on_click=add_day),
        ]
    )
