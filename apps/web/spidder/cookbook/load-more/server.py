"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

Each page says which it is, how many there are and how big they are, so the
app knows whether to offer another.
"""

from math import ceil

from fastapi import FastAPI

app = FastAPI()

SIZE = 10
EVENTS = [
    {"id": 34, "who": "Ada Lovelace", "did": "merged", "what": "pull request #240", "when": "Just now"},
    {"id": 33, "who": "Edsger Dijkstra", "did": "deployed", "what": "v2.48 to production", "when": "4 min ago"},
    {"id": 32, "who": "Margaret Hamilton", "did": "renamed", "what": "the Beacon project", "when": "18 min ago"},
    {"id": 31, "who": "Katherine Johnson", "did": "pinned", "what": "the on-call guide", "when": "42 min ago"},
    {"id": 30, "who": "Alan Turing", "did": "commented on", "what": "issue #228", "when": "1 hour ago"},
    {"id": 29, "who": "Grace Hopper", "did": "reviewed", "what": "pull request #225", "when": "2 hours ago"},
    {"id": 28, "who": "Ada Lovelace", "did": "archived", "what": "the Q3 roadmap", "when": "3 hours ago"},
    {"id": 27, "who": "Edsger Dijkstra", "did": "opened", "what": "issue #219", "when": "5 hours ago"},
    {"id": 26, "who": "Margaret Hamilton", "did": "closed", "what": "issue #216", "when": "6 hours ago"},
    {"id": 25, "who": "Katherine Johnson", "did": "invited", "what": "Barbara Liskov to the workspace", "when": "8 hours ago"},
    {"id": 24, "who": "Alan Turing", "did": "merged", "what": "pull request #210", "when": "Yesterday, 18:20"},
    {"id": 23, "who": "Grace Hopper", "did": "deployed", "what": "v2.46 to production", "when": "Yesterday, 16:05"},
    {"id": 22, "who": "Ada Lovelace", "did": "renamed", "what": "the Compass project", "when": "Yesterday, 14:47"},
    {"id": 21, "who": "Edsger Dijkstra", "did": "pinned", "what": "the release checklist", "when": "Yesterday, 11:30"},
    {"id": 20, "who": "Margaret Hamilton", "did": "commented on", "what": "issue #198", "when": "Yesterday, 09:12"},
    {"id": 19, "who": "Katherine Johnson", "did": "reviewed", "what": "pull request #195", "when": "Dec 19, 12:15"},
    {"id": 18, "who": "Alan Turing", "did": "archived", "what": "the 2025 hiring plan", "when": "Dec 19, 17:32"},
    {"id": 17, "who": "Grace Hopper", "did": "opened", "what": "issue #189", "when": "Dec 19, 13:49"},
    {"id": 16, "who": "Ada Lovelace", "did": "closed", "what": "issue #186", "when": "Dec 18, 09:06"},
    {"id": 15, "who": "Edsger Dijkstra", "did": "invited", "what": "Frances Allen to the workspace", "when": "Dec 18, 14:23"},
    {"id": 14, "who": "Margaret Hamilton", "did": "merged", "what": "pull request #180", "when": "Dec 18, 10:40"},
    {"id": 13, "who": "Katherine Johnson", "did": "deployed", "what": "v2.43 to production", "when": "Dec 17, 15:57"},
    {"id": 12, "who": "Alan Turing", "did": "renamed", "what": "the Delta project", "when": "Dec 17, 11:14"},
    {"id": 11, "who": "Grace Hopper", "did": "pinned", "what": "the design principles", "when": "Dec 17, 16:31"},
    {"id": 10, "who": "Ada Lovelace", "did": "commented on", "what": "issue #168", "when": "Dec 16, 12:48"},
    {"id": 9, "who": "Edsger Dijkstra", "did": "reviewed", "what": "pull request #165", "when": "Dec 16, 17:05"},
    {"id": 8, "who": "Margaret Hamilton", "did": "archived", "what": "the old pricing page", "when": "Dec 16, 13:22"},
    {"id": 7, "who": "Katherine Johnson", "did": "opened", "what": "issue #159", "when": "Dec 15, 09:39"},
    {"id": 6, "who": "Alan Turing", "did": "closed", "what": "issue #156", "when": "Dec 15, 14:56"},
    {"id": 5, "who": "Grace Hopper", "did": "invited", "what": "Radia Perlman to the workspace", "when": "Dec 15, 10:13"},
    {"id": 4, "who": "Ada Lovelace", "did": "merged", "what": "pull request #150", "when": "Dec 12, 15:30"},
    {"id": 3, "who": "Edsger Dijkstra", "did": "deployed", "what": "v2.41 to production", "when": "Dec 12, 11:47"},
    {"id": 2, "who": "Margaret Hamilton", "did": "renamed", "what": "the Ember project", "when": "Dec 12, 16:04"},
    {"id": 1, "who": "Katherine Johnson", "did": "pinned", "what": "the January goals", "when": "Dec 11, 12:21"},
]


@app.get("/api/activity")
def activity(page: int = 1):
    pages = max(1, ceil(len(EVENTS) / SIZE))
    page = min(max(page, 1), pages)
    return {"items": EVENTS[(page - 1) * SIZE : page * SIZE], "page": page, "pages": pages, "size": SIZE, "total": len(EVENTS)}
