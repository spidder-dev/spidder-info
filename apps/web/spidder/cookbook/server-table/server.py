"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

It sorts, filters and cuts out one page; a database would do the same with
ORDER BY, WHERE, LIMIT and OFFSET.
"""

from datetime import date, timedelta
from math import ceil

from fastapi import FastAPI, HTTPException

app = FastAPI()

PAGE_SIZE = 8
CUSTOMERS = [
    "Alder & Finch", "Brightwater Co", "Cobalt Labs", "Dunmore Studio", "Evergreen Health", "Foxglove Media",
    "Granite Works", "Halcyon Travel", "Ironbark Supply", "Juniper Dental", "Kestrel Analytics", "Lumen Print", "Marlow Bikes",
]


def make(i: int) -> dict:
    """The same 46 invoices every time, newest first."""
    if i % 9 == 4:
        status = "Overdue"
    elif i < 3 or (i < 20 and i % 5 == 2):
        status = "Open"
    else:
        status = "Paid"
    return {
        "number": f"INV-{1046 - i}",
        "customer": CUSTOMERS[i * 5 % len(CUSTOMERS)],
        "status": status,
        "issued": (date(2026, 12, 18) - timedelta(days=i * 2 + i % 3)).isoformat(),
        "amount": (i * 104729 + 35113) % 480000 + 12000,
    }


invoices = [make(i) for i in range(46)]


@app.get("/api/invoices")
def list_invoices(status: str = "all", sort: str = "-issued", page: int = 1):
    key = sort.removeprefix("-")
    if key not in ("customer", "issued", "amount"):
        raise HTTPException(422, f"Can't sort by {key}")
    rows = [i for i in invoices if status == "all" or i["status"].lower() == status]
    rows = sorted(rows, key=lambda i: i[key], reverse=sort.startswith("-"))
    pages = max(1, ceil(len(rows) / PAGE_SIZE))
    page = min(max(page, 1), pages)
    return {
        "rows": rows[(page - 1) * PAGE_SIZE : page * PAGE_SIZE],
        "page": page,
        "pages": pages,
        "total": len(rows),
    }
