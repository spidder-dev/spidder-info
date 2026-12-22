"""A chart from your data: use= given the function itself."""

from spidder import component, js, state, div


@js("https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@eafa55e54820e2bc18e3065742016f71bdf5a37d/apps/web/spidder/cookbook/chart/chart.js", name="drawChart")
def draw_chart(element, labels: list, current: list, previous: list, kind: str): ...


@component
def Sales():
    values, set_values = state([4200, 4590, 4520])
    return div(className="h-64", use=draw_chart)
