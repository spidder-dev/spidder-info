"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

The response times move a little at each load, and the email service slows
down for two loads in every six, so the page has something to show.
"""

from fastapi import FastAPI

app = FastAPI()

services = [
    {"name": "API", "latency": 82},
    {"name": "Web app", "latency": 140},
    {"name": "Database", "latency": 12},
    {"name": "Background jobs", "latency": 230},
    {"name": "Email delivery", "latency": 410},
    {"name": "Search", "latency": 95},
]
loads = 0


@app.get("/api/status")
def status():
    global loads
    load = loads
    loads += 1
    rows = []
    for i, service in enumerate(services):
        slow = service["name"] == "Email delivery" and 2 <= load % 6 <= 3
        rows.append({
            "name": service["name"],
            "latency": 2400 + 37 * load if slow else service["latency"] + (load * 7 + i * 13) % 23,
            "status": "Degraded" if slow else "Operational",
        })
    return {"services": rows}
