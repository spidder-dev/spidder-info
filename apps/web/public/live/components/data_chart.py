from spidder import component, div, js
from spidder.ui import DataChart, DataTable


# In your app, the address of a route made with spidder.server's table_route.
@js("./pretend_sales.js", name="pretendSales")
def pretend_sales() -> str: ...


@component
def DataChartDemo():
    # The same address and the same name in the link: pressing a bar shows its rows in the table.
    return div(
        className="flex w-[46rem] max-w-full flex-col gap-8",
        children=[
            div(
                className="grid grid-cols-1 gap-8 sm:grid-cols-2",
                children=[
                    DataChart(pretend_sales(), x="placed", by="month", y="total", label="Sales by month", prefix="$", link="sales", height=180),
                    DataChart(pretend_sales(), x="status", y="total", label="Sales by status", prefix="$", link="sales", horizontal=True),
                ],
            ),
            DataTable(
                pretend_sales(),
                label="Sales",
                link="sales",
                page_size=5,
                search=True,
                columns=[
                    {"key": "placed", "filter": True},
                    {"key": "customer", "avatar": True},
                    {"key": "email", "hidden": True},
                    {"key": "city", "hidden": True},
                    {"key": "status", "badge": {"Paid": "green", "Open": "amber"}, "filter": ["Open", "Paid", "Refunded", None]},
                    {"key": "total", "format": lambda value: f"${value:,.2f}"},
                ],
            ),
        ],
    )
