from spidder.testing import Screen, click, fill, mock_fetch, render, wait

from app import Log


def line(id: int, level: str, message: str) -> str:
    return (
        f'{{"id": {id}, "at": {1000 + id}, "time": "09:41:0{id}.118", "level": "{level}", "service": "api", '
        f'"message": "{message}", "details": {{"order": {1000 + id}}}}}\n'
    )


FOUR = [line(1, "INFO", "GET /orders"), line(2, "WARN", "Slow query"), line(3, "ERROR", "Card declined"), line(4, "INFO", "POST /orders")]


def four_lines():
    """All four lines at once. The server then ends its answer, so the app asks for what comes after them."""
    mock_fetch("/api/logs?after=0", pieces=FOUR, every=0.1)
    mock_fetch("/api/logs?after=4", pieces=["\n"], delay=600)


def messages(screen: Screen) -> list:
    return [message.text for message in screen.find_all(css="li > button > span:last-child")]


def test_lines_appear_as_they_are_written():
    mock_fetch("/api/logs?after=0", pieces=FOUR, delay=1, every=1)
    screen = render(Log())
    assert screen.has(text="Waiting for the first line…")
    wait(1)
    assert screen.find(role="status").text == "Live"
    assert messages(screen) == ["GET /orders"]
    wait(1)
    assert messages(screen) == ["GET /orders", "Slow query"]


def test_pause_holds_the_screen_and_counts():
    mock_fetch("/api/logs?after=0", pieces=FOUR, delay=1, every=1)
    screen = render(Log())
    wait(2)
    click(screen.find(role="button", name="Pause"))
    assert screen.find(role="status").text == "Paused"
    wait(1)
    assert messages(screen) == ["GET /orders", "Slow query"]
    click(screen.find(role="button", name="1 new line"))
    assert messages(screen) == ["GET /orders", "Slow query", "Card declined"]


def test_filter_and_search():
    four_lines()
    screen = render(Log())
    wait(0.5)
    click(screen.find(role="button", name="Errors 1"))
    assert messages(screen) == ["Card declined"]
    click(screen.find(role="button", name="All 4"))
    fill(screen.find(label="Search the log"), "ORDERS")
    assert messages(screen) == ["GET /orders", "POST /orders"]
    fill(screen.find(label="Search the log"), "nothing like it")
    assert screen.has(text="No lines match.")


def test_a_line_opens_for_its_details():
    four_lines()
    screen = render(Log())
    wait(0.5)
    click(screen.find(css="li:nth-child(3) button"))
    assert screen.has(text="order: 1003")


def test_a_lost_connection_comes_back_where_it_was():
    mock_fetch("/api/logs?after=0", pieces=FOUR[:2], cut_off=True)
    later = mock_fetch("/api/logs?after=2", pieces=FOUR[2:], delay=0.5, every=0.1)
    mock_fetch("/api/logs?after=4", pieces=["\n"], delay=600)
    screen = render(Log())
    assert screen.find(role="status").text == "Connection lost. Trying again in 3s"
    assert messages(screen) == ["GET /orders", "Slow query"]
    wait(1)
    assert screen.find(role="status").text == "Connection lost. Trying again in 2s"
    assert len(later.requests) == 0
    wait(3)
    assert len(later.requests) == 1
    assert messages(screen) == ["GET /orders", "Slow query", "Card declined", "POST /orders"]


def test_a_server_that_was_never_there():
    first = mock_fetch("/api/logs?after=0", status=503)
    screen = render(Log())
    assert screen.find(role="status").text == "Connection lost. Trying again in 3s"
    wait(3)
    assert len(first.requests) == 2
