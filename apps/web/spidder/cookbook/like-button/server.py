"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

Liking a post the server no longer has answers 404, as when its author
deleted it after the feed was loaded.
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

posts = [
    {"id": 1, "author": "Ada Lovelace", "role": "Engineering", "posted": "2h",
     "text": "Search now covers every workspace. Type a project, a person or a file, and it's there in under 100 ms.",
     "likes": 24, "liked": False, "replies": 6},
    {"id": 2, "author": "Grace Hopper", "role": "Platform", "posted": "5h",
     "text": "Deploys are down from four minutes to forty seconds. Thanks to everyone who tested the new pipeline.",
     "likes": 1180, "liked": True, "replies": 31},
    {"id": 3, "author": "Katherine Johnson", "role": "Data", "posted": "Yesterday",
     "text": "The usage dashboard has a new chart for weekly active teams. Feedback welcome in the thread.",
     "likes": 9, "liked": False, "replies": 2},
    {"id": 4, "author": "Alan Turing", "role": "Research", "posted": "Yesterday",
     "text": "Draft notes on the offline mode are up. Fair warning: they're long.",
     "likes": 3, "liked": False, "replies": 0},
]
# Alan deleted his post after the feed was loaded: the feed still shows it, the server doesn't have it.
deleted = {4}


class Like(BaseModel):
    liked: bool


@app.get("/api/posts")
def list_posts():
    return posts


@app.put("/api/posts/{post_id}/like")
def like_post(post_id: int, like: Like):
    post = next((p for p in posts if p["id"] == post_id and p["id"] not in deleted), None)
    if post is None:
        raise HTTPException(404, "No such post")
    if like.liked != post["liked"]:
        post["likes"] += 1 if like.liked else -1
        post["liked"] = like.liked
    return {"liked": post["liked"], "likes": post["likes"]}
