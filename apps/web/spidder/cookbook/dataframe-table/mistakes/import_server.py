from spidder import component
from spidder.server import table_route
from spidder.ui import DataTable


@component
def Orders():
    return DataTable("/api/orders", label="Orders")
