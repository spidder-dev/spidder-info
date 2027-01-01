"""The server for assistant.py and customers.py. Run it with: uvicorn server:app --port 8001"""

import json
import time

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI()


class Question(BaseModel):
    question: str


def write_answer(question: str):
    # Your AI provider's own streaming call goes here: yield each piece of text it gives.
    for word in f"You asked: {question} A real model would answer here, a few words at a time.".split():
        time.sleep(0.15)
        yield word + " "


@app.post("/api/chat")
def chat(body: Question):
    return StreamingResponse(write_answer(body.question), media_type="text/plain")


PROBLEMS = {37: "no email address", 142: "already a customer"}


def import_rows(total: int):
    for row in range(1, total + 1):
        time.sleep(0.02)  # saving one customer
        problem = PROBLEMS.get(row)
        # One JSON value on each line: every tenth row, the last one, and each problem.
        if problem or row % 10 == 0 or row == total:
            yield json.dumps({"done": row, "total": total, "problem": problem}) + "\n"


@app.post("/api/customers/import")
def import_customers():
    return StreamingResponse(import_rows(200), media_type="application/x-ndjson")
