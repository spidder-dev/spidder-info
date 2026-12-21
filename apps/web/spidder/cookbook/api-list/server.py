"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

A new order arrives each time the list is loaded again, so Refresh has
something to show.
"""

from fastapi import FastAPI

app = FastAPI()

orders = [
    {"id": 1042, "customer": "Ada Lovelace", "total": 12900, "status": "Paid", "placed": "Today, 09:41"},
    {"id": 1041, "customer": "Grace Hopper", "total": 4850, "status": "Pending", "placed": "Today, 08:15"},
    {"id": 1040, "customer": "Alan Turing", "total": 23000, "status": "Paid", "placed": "Yesterday"},
    {"id": 1039, "customer": "Katherine Johnson", "total": 1999, "status": "Refunded", "placed": "Yesterday"},
    {"id": 1038, "customer": "Linus Torvalds", "total": 7425, "status": "Paid", "placed": "Mon"},
]
incoming = [
    {"id": 1043, "customer": "Margaret Hamilton", "total": 5600, "status": "Pending", "placed": "Just now"},
    {"id": 1044, "customer": "Tim Berners-Lee", "total": 15000, "status": "Paid", "placed": "Just now"},
    {"id": 1045, "customer": "Barbara Liskov", "total": 3275, "status": "Pending", "placed": "Just now"},
]
loads = 0


@app.get("/api/orders")
def list_orders():
    global loads
    if loads > 0 and incoming:
        orders.insert(0, incoming.pop(0))
    loads += 1
    return orders
