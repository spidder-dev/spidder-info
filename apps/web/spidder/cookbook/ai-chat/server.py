"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8001
    spidder dev app.py --api http://127.0.0.1:8001

It has a few answers of its own, so it runs without an AI provider. Put your
provider's streaming call in write_answer: the app stays as it is.
"""

import time
from typing import Literal

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

app = FastAPI()

ANSWERS = {
    "sky": "Sunlight is a mix of colours. As it passes through the air, tiny molecules scatter the blue part of it far more "
    "than the red.\n\nSo blue light reaches your eyes from every direction, and the whole sky looks blue.",
    "silk": "A spider keeps its silk as a liquid, in glands inside its body. It pulls the liquid out through small spouts "
    "called spinnerets, and the pulling turns it into a solid thread.\n\nMany spiders have several glands, each for a "
    "different kind of silk.",
    "haiku": "Indented with care,\na quiet snake sheds its bugs:\nall the tests are green.",
}
OTHER = (
    "I'm a stand-in, not a real AI, so I only know about the sky, spider silk and one haiku.\n\n"
    "Connect a model on your server, and its answers appear here in the same way."
)


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=20_000)


class Conversation(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=200)


def write_answer(messages: list[Message]):
    # Your AI provider's streaming call goes here. Send it the messages, and yield each piece of text it gives.
    asked = messages[-1].content.lower()
    text = next((answer for word, answer in ANSWERS.items() if word in asked), OTHER)
    time.sleep(0.6)
    for word in text.split(" "):
        yield word + " "
        time.sleep(0.06)


@app.post("/api/chat")
def chat(body: Conversation):
    return StreamingResponse(write_answer(body.messages), media_type="text/plain")
