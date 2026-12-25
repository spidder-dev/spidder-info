from spidder import component, div, js
from spidder.ui import DataTable


# In your app, the address of a route made with spidder.server's table_route.
@js("./pretend_sales.js", name="pretendSales")
def pretend_sales() -> str: ...


@component
def DataTableDemo():
    return div(
        DataTable(
            pretend_sales(),
            label="Orders",
            page_size=6,
            search=True,
            download=True,
            columns=[
                {"key": "customer", "avatar": True},
                {"key": "status", "badge": {"Paid": "green", "Open": "amber"}},
                {"key": "total", "format": lambda value: f"${value:,.2f}"},
            ],
        ),
        className="w-[46rem] max-w-full",
    )
