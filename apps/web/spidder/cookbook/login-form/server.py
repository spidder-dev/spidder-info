"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

It knows one account: ada@example.com, with the password analytical. After
five wrong passwords in a minute it answers 429 until the minute is up.
"""

import hashlib
import hmac
import secrets
import time

from fastapi import FastAPI, HTTPException, Request, Response
from pydantic import BaseModel

app = FastAPI()


def hash_password(password: str, salt: bytes) -> bytes:
    """Keep a slow hash of each password, never the password itself."""
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)


salt = secrets.token_bytes(16)
accounts = {
    "ada@example.com": {
        "name": "Ada Lovelace",
        "salt": salt,
        "hash": hash_password("analytical", salt),
        "tasks_due": 3,
        "unread": 12,
    },
}
sessions: dict[str, str] = {}
wrong_tries: list[float] = []


class Credentials(BaseModel):
    email: str
    password: str


@app.post("/api/login")
def login(credentials: Credentials, response: Response):
    now = time.monotonic()
    wrong_tries[:] = [t for t in wrong_tries if now - t < 60]
    if len(wrong_tries) >= 5:
        raise HTTPException(429, "Too many tries")
    email = credentials.email.strip().lower()
    account = accounts.get(email)
    if account is None or not hmac.compare_digest(account["hash"], hash_password(credentials.password, account["salt"])):
        wrong_tries.append(now)
        # The same answer for an unknown email and a wrong password, so it can't be used to find accounts.
        raise HTTPException(401, "Wrong email or password")
    token = secrets.token_urlsafe(32)
    sessions[token] = email
    # The browser keeps the session in a cookie that scripts can't read.
    response.set_cookie("session", token, httponly=True, samesite="lax")
    return {"name": account["name"], "email": email, "tasks_due": account["tasks_due"], "unread": account["unread"]}


@app.post("/api/logout", status_code=204)
def logout(request: Request):
    sessions.pop(request.cookies.get("session", ""), None)
    response = Response(status_code=204)
    response.delete_cookie("session")
    return response
