from spidder import component, div, span
from spidder.ui import Sparkline

# A line small enough to sit beside a number: each product's sales on the
# last 12 days, with no axes.
PRODUCTS = [
    {"name": "Wool socks", "sold": [31, 28, 35, 33, 40, 38, 44, 42, 47, 51, 49, 55]},
    {"name": "Canvas cap", "sold": [18, 21, 19, 17, 16, 18, 15, 14, 15, 13, 12, 12]},
    {"name": "Linen shirt", "sold": [12, 14, 13, 15, 14, 16, 15, 17, 16, 15, 17, 16]},
]


@component
def SparklineDemo():
    return div(
        [
            div(
                span(product["name"], className="w-28 text-sm text-zinc-900"),
                Sparkline(product["sold"], label=f"{product['name']}, sold on the last 12 days", height=32, className="w-40"),
                span(f"{product['sold'][-1]} today", className="text-sm tabular-nums text-zinc-500"),
                key=product["name"],
                className="flex items-center gap-4",
            )
            for product in PRODUCTS
        ],
        className="flex w-full flex-col gap-3",
    )
