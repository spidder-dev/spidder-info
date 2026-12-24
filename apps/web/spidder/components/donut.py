from spidder import component
from spidder.ui import Donut

# The last 7 days' revenue by channel: three parts, the most a donut reads
# well with, and the total in the middle.
CHANNELS = [
    {"channel": "Online", "revenue": 18949},
    {"channel": "In store", "revenue": 8821},
    {"channel": "Wholesale", "revenue": 4900},
]


@component
def DonutDemo():
    return Donut(CHANNELS, name="channel", value="revenue", center="$32.7k", caption="7 days", label="Revenue by channel, last 7 days", prefix="$")
