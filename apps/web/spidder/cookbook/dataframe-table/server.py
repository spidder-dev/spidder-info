"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install spidder pandas fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

The DataFrame here is made up. Yours comes from read_csv, read_sql or
read_parquet.
"""

from datetime import date, timedelta

import pandas as pd
from fastapi import FastAPI
from spidder.server import table_route

FIRST = ["Ada", "Grace", "Linus", "Margaret", "Alan", "Katherine", "Barbara", "Zoë"]
LAST = ["Lovelace", "Hopper", "Torvalds", "Hamilton", "Turing", "Johnson", "Liskov"]
STATUSES = ["Paid", "Paid", "Open", "Paid", "Refunded"]

df = pd.DataFrame(
    {
        "order": 1001 + i,
        "placed": date(2026, 1, 1) + timedelta(days=i * 37 % 350),
        "customer": f"{FIRST[i * 5 % 8]} {LAST[i * 3 % 7]}",
        "status": None if i % 11 == 6 else STATUSES[i * 7 % 5],
        "total": (i * 7919 % 48000 + 950) / 100,
        "cost": (i * 7919 % 48000 + 950) // 3 / 100,
    }
    for i in range(1240)
)

app = FastAPI()

# `cost` isn't listed, so it never leaves the server. A real app puts its login check here too:
# dependencies=[Depends(signed_in)].
table_route(app, "/api/orders", df, columns=["order", "placed", "customer", "status", "total"])
