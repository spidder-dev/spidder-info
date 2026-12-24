from spidder import component
from spidder.ui import FunnelChart

# A week's visitors on their way to an order.
STEPS = [
    {"step": step, "people": people}
    for step, people in zip(["Visited", "Viewed a product", "Added to cart", "Started checkout", "Ordered"], [48200, 21700, 6900, 3300, 1284])
]


@component
def FunnelChartDemo():
    return FunnelChart(STEPS, name="step", value="people", label="From visit to order, last 7 days")
