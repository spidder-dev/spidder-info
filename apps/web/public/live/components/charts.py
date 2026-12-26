from spidder import component, div, h3, p, state

from spidder.ui import AreaChart, BarChart, Donut, FunnelChart, GoalBars, Heatmap, Histogram, LineChart, ScatterChart, SegmentedBar, Stat, Waterfall

# A shop's revenue, from the spidder Cookbook's chart recipe.
MONTHS = [
    {"month": month, "revenue": revenue, "before": before}
    for month, revenue, before in zip(
        ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
        [114300, 80300, 76500, 90300, 90000, 98500, 98700, 93500, 99400, 103000, 113300, 128500],
        [93800, 64700, 61900, 71900, 71200, 78100, 77700, 72800, 77600, 78700, 85500, 101200],
    )
]
DAYS = [
    {"day": day, "revenue": revenue, "before": before}
    for day, revenue, before in zip(
        [f"Nov {d}" for d in range(22, 31)] + [f"Dec {d}" for d in range(1, 22)],
        [4240, 3790, 3770, 3770, 3960, 5410, 4590, 4340, 4590, 3950, 4330, 4360, 4600, 5120, 4890,
         4150, 4200, 4230, 4260, 4690, 4880, 4890, 4440, 4400, 4590, 4520, 4670, 5070, 5160, 4260],
        [3690, 3880, 3910, 2900, 3040, 3150, 3530, 3570, 4400, 3880, 3050, 3210, 3650, 3730, 3740,
         4280, 3900, 3600, 3340, 3480, 3690, 3880, 4590, 4020, 3540, 3480, 3650, 3910, 4400, 4480],
    )
]


# The last 7 days' revenue by channel: the recipe's total, split as the chart designs split it.
CHANNELS = [
    {"channel": "Online", "revenue": 18949},
    {"channel": "In store", "revenue": 8821},
    {"channel": "Wholesale", "revenue": 4900},
]
# The 7 days' revenue by product, and each month's by channel: made up for the chart designs,
# over the recipe's totals.
PRODUCTS = [
    {"product": product, "revenue": revenue}
    for product, revenue in zip(
        ["Wool socks", "Canvas cap", "Linen shirt", "Other", "Rain jacket", "Leather tote"],
        [7350, 2610, 9800, 2130, 4900, 5880],
    )
]
ONLINE = [0.52, 0.53, 0.53, 0.54, 0.55, 0.55, 0.56, 0.56, 0.57, 0.57, 0.58, 0.60]
STORE = [0.31, 0.31, 0.30, 0.30, 0.29, 0.29, 0.29, 0.28, 0.28, 0.27, 0.27, 0.26]
BY_CHANNEL = [
    {
        "month": month["month"],
        "online": round(month["revenue"] * ONLINE[i]),
        "store": round(month["revenue"] * STORE[i]),
        "wholesale": month["revenue"] - round(month["revenue"] * ONLINE[i]) - round(month["revenue"] * STORE[i]),
    }
    for i, month in enumerate(MONTHS)
]
# Three months at a time, this year and the year before.
SEASONS = [
    {
        "season": season,
        "revenue": sum([month["revenue"] for month in MONTHS[3 * i : 3 * i + 3]]),
        "before": sum([month["before"] for month in MONTHS[3 * i : 3 * i + 3]]),
    }
    for i, season in enumerate(["Dec–Feb", "Mar–May", "Jun–Aug", "Sep–Nov"])
]
# A week's visitors on their way to an order, and each channel against its goal: made up for the
# chart designs (the channels' revenue is the 7 days' split above).
FUNNEL = [
    {"step": step, "people": people}
    for step, people in zip(
        ["Visited", "Viewed a product", "Added to cart", "Started checkout", "Ordered"], [48200, 21700, 6900, 3300, 1284]
    )
]
GOALS = [
    {"channel": "Online", "revenue": 18949, "goal": 20000},
    {"channel": "In store", "revenue": 8821, "goal": 8000},
    {"channel": "Wholesale", "revenue": 4900, "goal": 6000},
]
# Each of the 30 days' orders: made up for the preview, from its revenue and an average order
# between $27 and $36.
AVERAGE = [33.1, 27.9, 31.4, 29.0, 34.2, 35.6, 30.1, 28.7, 33.9, 27.4, 32.8, 29.6, 35.2, 33.0, 30.4,
           28.2, 33.6, 30.9, 27.8, 34.5, 31.2, 29.4, 34.8, 30.0, 32.7, 28.9, 35.0, 31.8, 33.4, 29.1]
ORDERS = [{"day": day["day"], "orders": round(day["revenue"] / AVERAGE[i]), "revenue": day["revenue"]} for i, day in enumerate(DAYS)]
# The 30 days as a calendar, and a week's orders by hour: the hours made up for the preview, busier
# in the evening and at the weekend.
CALENDAR = [{"day": f"2026-11-{22 + i:02d}" if i < 9 else f"2026-12-{i - 8:02d}", "revenue": day["revenue"]} for i, day in enumerate(DAYS)]
HOURS = [
    {"weekday": weekday, "hour": f"{hour}:00", "orders": 4 + (hour - 8) * 2 + (6 if hour >= 18 else 0) + (5 if w >= 4 else 0) + (w * 3 + hour) % 5}
    for w, weekday in enumerate(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
    for hour in range(8, 22)
]
THIRTY_DAYS = sum([day["revenue"] for day in DAYS])
THIRTY_BEFORE = sum([day["before"] for day in DAYS])
YEAR = sum([month["revenue"] for month in MONTHS])
YEAR_BEFORE = sum([month["before"] for month in MONTHS])
# How each channel took last year's revenue to this year's: made up for the chart designs, adding
# up to the recipe's two totals.
CHANGES = [
    {"channel": "Online", "change": 198400},
    {"channel": "In store", "change": 71300},
    {"channel": "Wholesale", "change": -18500},
]


@component
def ChartsDemo():
    products, set_products = state(["Rain jacket"])
    sold = sum([product["revenue"] for product in PRODUCTS if product["product"] in products or not products])
    return div(
        className="grid w-full max-w-3xl gap-6",
        children=[
            div(
                className="grid gap-4 sm:grid-cols-3",
                children=[
                    Stat(
                        "Revenue, last 30 days",
                        f"${THIRTY_DAYS:,}",
                        change=(THIRTY_DAYS - THIRTY_BEFORE) / THIRTY_BEFORE * 100,
                        since="vs the 30 days before",
                        trend=[day["revenue"] for day in DAYS],
                    ),
                    Stat(
                        "Revenue, last 12 months",
                        f"${YEAR:,}",
                        change=(YEAR - YEAR_BEFORE) / YEAR_BEFORE * 100,
                        since="vs the year before",
                        trend=[month["revenue"] for month in MONTHS],
                    ),
                    Stat("Best day", "$5,410", since="Nov 27"),
                ],
            ),
            div(
                className="flex flex-col gap-1",
                children=[
                    h3("Revenue per day", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                    p("Nov 22 – Dec 21, against the 30 days before", className="text-sm text-zinc-500 dark:text-zinc-400"),
                    LineChart(
                        DAYS,
                        x="day",
                        y=["revenue", "before"],
                        names=["This period", "The 30 days before"],
                        label="Revenue per day",
                        prefix="$",
                    ),
                ],
            ),
            div(
                className="flex flex-col gap-1",
                children=[
                    h3("Revenue per day", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                    p("The last 30 days", className="text-sm text-zinc-500 dark:text-zinc-400"),
                    AreaChart(DAYS, x="day", y="revenue", label="Revenue per day, last 30 days", prefix="$", height=180),
                ],
            ),
            div(
                className="flex flex-col gap-1",
                children=[
                    h3("Revenue per month", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                    p("Dec 2025 – Nov 2026", className="text-sm text-zinc-500 dark:text-zinc-400"),
                    BarChart(
                        MONTHS,
                        x="month",
                        y="revenue",
                        label="Revenue per month",
                        prefix="$",
                    ),
                ],
            ),
            div(
                className="flex flex-col gap-1",
                children=[
                    h3("Revenue by channel, per month", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                    p("Stacked: each month's bar split by channel", className="text-sm text-zinc-500 dark:text-zinc-400"),
                    BarChart(
                        BY_CHANNEL,
                        x="month",
                        y=["online", "store", "wholesale"],
                        names=["Online", "In store", "Wholesale"],
                        stacked=True,
                        label="Revenue by channel, per month",
                        prefix="$",
                    ),
                ],
            ),
            div(
                className="grid gap-6 sm:grid-cols-2",
                children=[
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("This year against the year before", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p("Three months at a time", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            BarChart(
                                SEASONS,
                                x="season",
                                y=["revenue", "before"],
                                names=["This year", "The year before"],
                                label="Revenue, three months at a time",
                                prefix="$",
                                height=200,
                            ),
                        ],
                    ),
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("Revenue by product", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p(f"Last 7 days, {products[0] if products else 'all products'}: ${sold:,}", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            BarChart(
                                PRODUCTS,
                                x="product",
                                y="revenue",
                                horizontal=True,
                                sort=True,
                                label="Revenue by product",
                                prefix="$",
                                picked=products,
                                on_pick=set_products,
                            ),
                        ],
                    ),
                ],
            ),
            div(
                className="grid gap-6 sm:grid-cols-2",
                children=[
                    div(
                        className="flex flex-col gap-3",
                        children=[
                            h3("Revenue by channel", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            SegmentedBar(CHANNELS, name="channel", value="revenue", label="Revenue by channel, last 7 days", prefix="$"),
                        ],
                    ),
                    div(
                        className="flex flex-col gap-3",
                        children=[
                            h3("The same, round a ring", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            Donut(CHANNELS, name="channel", value="revenue", caption="7 days", label="Revenue by channel, last 7 days, as a ring", prefix="$"),
                        ],
                    ),
                ],
            ),
            div(
                className="grid gap-6 sm:grid-cols-2",
                children=[
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("How revenue is spread", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p("The last 30 days, by revenue, in $250 steps", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            Histogram(DAYS, value="revenue", step=250, start=3500, items="days", label="Days by revenue", prefix="$", height=200),
                        ],
                    ),
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("From last year to this year", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p("What each channel added", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            Waterfall(
                                CHANGES,
                                name="channel",
                                value="change",
                                start=YEAR_BEFORE,
                                start_label="Last year",
                                end_label="This year",
                                label="Revenue, from last year to this year",
                                prefix="$",
                                height=200,
                            ),
                        ],
                    ),
                ],
            ),
            div(
                className="grid gap-6 sm:grid-cols-2",
                children=[
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("From visit to order", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p("Last 7 days", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            FunnelChart(FUNNEL, name="step", value="people", label="From visit to order"),
                        ],
                    ),
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("Revenue against goal", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p("Last 7 days, by channel", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            GoalBars(GOALS, name="channel", value="revenue", goal="goal", label="Revenue against goal", prefix="$"),
                        ],
                    ),
                ],
            ),
            div(
                className="flex flex-col gap-1",
                children=[
                    h3("Orders against revenue", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                    p("Each dot is a day: orders across, revenue up", className="text-sm text-zinc-500 dark:text-zinc-400"),
                    ScatterChart(ORDERS, x="orders", y="revenue", name="day", label="Orders against revenue", prefix="$"),
                ],
            ),
            div(
                className="grid gap-6 sm:grid-cols-2",
                children=[
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("Revenue per day", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p("Nov 22 – Dec 21, by weekday", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            Heatmap(CALENDAR, date="day", value="revenue", label="Revenue per day, as a calendar", prefix="$"),
                        ],
                    ),
                    div(
                        className="flex flex-col gap-1",
                        children=[
                            h3("Orders by hour", className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"),
                            p("A week, 8:00 to 21:00", className="text-sm text-zinc-500 dark:text-zinc-400"),
                            Heatmap(HOURS, x="hour", y="weekday", value="orders", label="Orders by hour and weekday"),
                        ],
                    ),
                ],
            ),
        ],
    )
