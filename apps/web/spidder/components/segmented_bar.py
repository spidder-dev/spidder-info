from spidder import component
from spidder.ui import SegmentedBar

# The last 7 days' revenue by product: every part's share and amount, in one bar.
PRODUCTS = [
    {"product": product, "revenue": revenue}
    for product, revenue in zip(
        ["Linen shirt", "Wool socks", "Leather tote", "Rain jacket", "Canvas cap", "Other"],
        [9800, 7350, 5880, 4900, 2610, 2130],
    )
]


@component
def SegmentedBarDemo():
    return SegmentedBar(PRODUCTS, name="product", value="revenue", label="Revenue by product, last 7 days", prefix="$")
