import pandas as pd
from spidder import component, div
from spidder.ui import Donut

ORDERS = [{"channel": "Online", "total": 84}, {"channel": "Stores", "total": 91}, {"channel": "Online", "total": 62}]


@component
def Channels():
    channels = pd.DataFrame(ORDERS).groupby("channel")["total"].sum()
    return div(
        Donut(channels, name="channel", value="total", label="Sales by channel", prefix="$"),
    )
