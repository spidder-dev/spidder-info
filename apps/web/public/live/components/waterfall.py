from spidder import component
from spidder.ui import Waterfall

# From last year's revenue to this year's, by what each channel added or took away.
CHANGES = [
    {"channel": "Online", "change": 198400},
    {"channel": "In store", "change": 71300},
    {"channel": "Wholesale", "change": -18500},
]


@component
def WaterfallDemo():
    return Waterfall(
        CHANGES,
        name="channel",
        value="change",
        start=935100,
        start_label="Last year",
        end_label="This year",
        label="Revenue, from last year to this year",
        prefix="$",
        height=200,
    )
