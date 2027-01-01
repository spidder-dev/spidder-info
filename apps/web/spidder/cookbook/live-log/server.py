"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8001
    spidder dev app.py --api http://127.0.0.1:8001

It writes a made-up log, a line or two a second. In your own server, put the
lines your app logs in LINES instead.
"""

import asyncio
import json
import random
import time
from collections import deque
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

SAMPLES = [
    ("INFO", "api", "GET /orders 200 in {ms} ms", {"path": "/orders", "status": 200}),
    ("INFO", "api", "GET /health 200 in 2 ms", {"path": "/health", "status": 200}),
    ("INFO", "worker", "Sent the receipt for order {order}", {"order": "{order}", "queue": "email"}),
    ("INFO", "api", "POST /orders 201 in {ms} ms", {"path": "/orders", "status": 201}),
    ("INFO", "worker", "Cleared 14 old sessions", {"took": "{ms} ms"}),
    ("WARN", "api", "Slow query: 1.8 s on orders", {"table": "orders", "rows": 48210}),
    ("ERROR", "pay", "Card declined for order {order}", {"order": "{order}", "amount": "$64.00", "reason": "insufficient funds"}),
]
# How often each one comes up.
WEIGHTS = [9, 5, 4, 4, 2, 2, 1]

# The newest thousand lines. Each has an id, higher than the last, so the page can say where it got to. It is made from
# the time, so ids go on rising when the server starts again.
LINES: deque = deque(maxlen=1000)


def write(at: float):
    level, service, message, details = random.choices(SAMPLES, WEIGHTS)[0]
    numbers = {"ms": random.randint(12, 140), "order": random.randint(1000, 9999)}
    LINES.append({
        "id": max(int(at * 1000), LINES[-1]["id"] + 1 if LINES else 0),
        "at": at,
        "time": datetime.fromtimestamp(at).strftime("%H:%M:%S.%f")[:12],
        "level": level,
        "service": service,
        "message": message.format(**numbers),
        "details": {k: v.format(**numbers) if isinstance(v, str) else v for k, v in details.items()},
    })


async def keep_writing():
    while True:
        await asyncio.sleep(random.uniform(0.2, 1))
        write(time.time())


@asynccontextmanager
async def lifespan(app: FastAPI):
    for ago in range(60, 0, -1):
        write(time.time() - ago)
    writing = asyncio.create_task(keep_writing())
    yield
    writing.cancel()


app = FastAPI(lifespan=lifespan)


async def follow(after: int):
    """Every line after `after`, then each new one as it is written. It ends after five minutes: the page connects again."""
    until = time.monotonic() + 300
    while time.monotonic() < until:
        for line in [line for line in LINES if line["id"] > after]:
            after = line["id"]
            yield json.dumps(line) + "\n"
        await asyncio.sleep(0.2)


@app.get("/api/logs")
def logs(after: int = 0):
    return StreamingResponse(follow(after), media_type="application/x-ndjson", headers={"X-Accel-Buffering": "no"})
