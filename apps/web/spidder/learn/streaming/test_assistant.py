from spidder.testing import click, mock_fetch, render, wait

from assistant import Assistant


def test_the_answer_grows():
    mock_fetch("/api/chat", method="POST", pieces=["Sunlight ", "is ", "scattered."], delay=1, every=0.5)
    screen = render(Assistant())
    click(screen.find(text="Why is the sky blue?"))
    assert screen.has(text="Thinking…")
    wait(1)
    assert screen.has(text="Sunlight")
    wait(1)
    assert screen.has(text="Sunlight is scattered.")
    assert screen.has(role="button", name="Ask")


def test_stop_keeps_what_came():
    mock_fetch("/api/chat", method="POST", pieces=["Sunlight ", "is ", "scattered."], delay=1, every=0.5)
    screen = render(Assistant())
    click(screen.find(text="Why is the sky blue?"))
    wait(1)
    click(screen.find(role="button", name="Stop"))
    wait(5)
    assert screen.has(text="Sunlight (stopped)")


def test_a_lost_connection_keeps_what_came():
    mock_fetch("/api/chat", method="POST", pieces=["Sunlight "], cut_off=True)
    screen = render(Assistant())
    click(screen.find(text="Why is the sky blue?"))
    assert screen.find(role="alert").text.startswith("The answer stopped:")
    assert screen.has(text="Sunlight")
