from spidder import component, state, div
from spidder.ui import BarChart, Select

# A shop's revenue by month, from the Cookbook's chart recipe, and each
# month split by channel. Pick a layout: the same rows, drawn four ways.
MONTHS = [
    {"month": month, "revenue": revenue, "before": before}
    for month, revenue, before in zip(
        ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
        [114300, 80300, 76500, 90300, 90000, 98500, 98700, 93500, 99400, 103000, 113300, 128500],
        [93800, 64700, 61900, 71900, 71200, 78100, 77700, 72800, 77600, 78700, 85500, 101200],
    )
]
BY_CHANNEL = [
    {"month": m["month"], "online": round(m["revenue"] * 0.56), "store": round(m["revenue"] * 0.29), "wholesale": m["revenue"] - round(m["revenue"] * 0.56) - round(m["revenue"] * 0.29)}
    for m in MONTHS
]
LAYOUTS = ["One series", "Side by side: this year and last", "Stacked by channel", "Across, largest first"]


@component
def BarChartDemo():
    layout, set_layout = state(LAYOUTS[0])
    return div(
        Select(layout, LAYOUTS, set_layout, label="Layout", className="max-w-xs"),
        BarChart(MONTHS, x="month", y="revenue", label="Revenue by month", prefix="$")
        if layout == LAYOUTS[0]
        else BarChart(MONTHS, x="month", y=["revenue", "before"], names=["This year", "Last year"], label="Revenue, this year and last", prefix="$")
        if layout == LAYOUTS[1]
        else BarChart(BY_CHANNEL, x="month", y=["online", "store", "wholesale"], names=["Online", "In store", "Wholesale"], stacked=True, label="Revenue by channel", prefix="$")
        if layout == LAYOUTS[2]
        else BarChart(MONTHS[-6:], x="month", y="revenue", horizontal=True, sort=True, label="The last six months, largest first", prefix="$"),
        className="flex w-full flex-col gap-4",
    )
