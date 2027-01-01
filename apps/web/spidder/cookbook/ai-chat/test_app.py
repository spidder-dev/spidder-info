from spidder.testing import Screen, click, fill, mock_fetch, render, wait

from app import Chat

SKY = "Why is the sky blue?"
PIECES = ["Sunlight ", "is ", "scattered."]


def answers():
    return mock_fetch("/api/chat", method="POST", pieces=PIECES, delay=1, every=0.5)


def ask(screen: Screen, text: str):
    fill(screen.find(label="Your question"), text)
    click(screen.find(role="button", name="Send"))


def test_the_answer_grows():
    answers()
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    assert screen.has(text="Thinking…")
    wait(1)
    assert screen.has(text="Sunlight")
    wait(1)
    assert screen.has(text="Sunlight is scattered.")
    assert screen.has(role="button", name="Send")
    assert screen.find(css="h1").text == SKY


def test_the_whole_chat_is_sent():
    sent = answers()
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    wait(3)
    ask(screen, "And at night?")
    assert [m["content"] for m in sent.requests[1].json["messages"]] == [SKY, "Sunlight is scattered.", "And at night?"]


def test_stop_keeps_what_came():
    answers()
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    wait(1)
    click(screen.find(role="button", name="Stop"))
    wait(5)
    assert screen.has(text="Sunlight")
    assert not screen.has(text="Sunlight is scattered.")
    assert screen.has(text="You stopped this answer.")


def test_stop_before_anything_came():
    answers()
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    click(screen.find(role="button", name="Stop"))
    assert screen.has(text="This question has no answer yet.")


def test_a_lost_connection_keeps_what_came_and_tries_again():
    mock_fetch("/api/chat", method="POST", pieces=["Sunlight "], cut_off=True)
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    assert screen.find(role="alert").text.startswith("The answer didn't finish:")
    assert screen.has(text="Sunlight")
    sent = answers()
    click(screen.find(role="button", name="Try again"))
    wait(3)
    assert screen.has(text="Sunlight is scattered.")
    assert not screen.has(role="alert")
    assert len(sent.requests[0].json["messages"]) == 1


def test_try_again_replaces_the_answer():
    sent = answers()
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    wait(3)
    click(screen.find(role="button", name="Try again"))
    assert len(sent.requests[1].json["messages"]) == 1
    wait(3)
    assert len(screen.find_all(text="Sunlight is scattered.")) == 1


def test_leaving_a_chat_keeps_the_answer_in_it():
    answers()
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    wait(1)
    click(screen.find(role="button", name="New chat"))
    assert screen.has(text="What would you like to know?")
    ask(screen, "Something else")
    wait(3)
    assert len(screen.find_all(css="aside li")) == 2
    click(screen.find(css="aside li:last-child button"))
    assert screen.find(css="h1").text == SKY
    assert screen.has(text="You stopped this answer.")


def test_delete_asks_first():
    answers()
    screen = render(Chat())
    click(screen.find(role="button", name=SKY))
    wait(3)
    click(screen.find(role="button", name="Delete"))
    click(screen.find(css="[role=dialog] button.bg-red-600, dialog button.bg-red-600"))
    assert screen.has(text="Your chats will be listed here.")
    assert screen.has(text="What would you like to know?")
