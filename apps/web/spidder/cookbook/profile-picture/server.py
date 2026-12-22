"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn python-multipart
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

The browser already turns away the wrong type and size, but anyone can send
this server anything, so it checks again: the size, and the file's first
bytes, which say what it really is whatever its name claims. Pictures are
kept in memory here; a real app would put them in storage.
"""

from fastapi import FastAPI, HTTPException, Response, UploadFile

app = FastAPI()

LIMIT = 5_000_000
me = {"name": "Ada Lovelace", "email": "ada@orbit.dev", "picture": None}
pictures: dict[int, tuple[bytes, str]] = {}


def kind(start: bytes) -> str | None:
    """What a file is, from its first bytes."""
    if start.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if start.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if start[:4] == b"RIFF" and start[8:12] == b"WEBP":
        return "image/webp"
    return None


@app.get("/api/me")
def get_me():
    return me


@app.post("/api/me/picture")
async def set_picture(picture: UploadFile):
    data = await picture.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise HTTPException(413, "Pictures can be up to 5 MB")
    found = kind(data[:12])
    if found is None:
        raise HTTPException(415, "That file isn't a PNG, JPG or WebP picture")
    number = len(pictures) + 1
    pictures[number] = (data, found)
    me["picture"] = f"/api/pictures/{number}"
    return {"picture": me["picture"]}


@app.delete("/api/me/picture", status_code=204)
def remove_picture():
    me["picture"] = None


@app.get("/api/pictures/{number}")
def get_picture(number: int):
    if number not in pictures:
        raise HTTPException(404, "No such picture")
    data, found = pictures[number]
    return Response(data, media_type=found)
