from spidder import component, state, div
from spidder.ui import LineChart, Switch

# A shop's revenue by month, from the Cookbook's chart recipe. Turn on the
# year before to draw it in grey behind this year's line.
MONTHS = [
    {"month": month, "revenue": revenue, "before": before}
    for month, revenue, before in zip(
        ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
        [114300, 80300, 76500, 90300, 90000, 98500, 98700, 93500, 99400, 103000, 113300, 128500],
        [93800, 64700, 61900, 71900, 71200, 78100, 77700, 72800, 77600, 78700, 85500, 101200],
    )
]


@component
def LineChartDemo():
    comparing, set_comparing = state(True)
    return div(
        Switch(comparing, set_comparing, label="Compare with last year"),
        LineChart(MONTHS, x="month", y=["revenue", "before"], names=["This year", "Last year"], label="Revenue by month", prefix="$")
        if comparing
        else LineChart(MONTHS, x="month", y="revenue", label="Revenue by month", prefix="$"),
        className="flex w-full flex-col gap-4",
    )
