from spidder.testing import click, render

from app import App


def marked(screen):
    """The menu links marked as the page shown."""
    return [link.text for link in screen.find_all(css="nav a[aria-current=page]")]


def test_opens_on_the_overview():
    screen = render(App())
    assert screen.has(role="heading", name="Overview")
    assert marked(screen) == ["Overview"]


def test_the_menu_changes_page_and_mark():
    screen = render(App())
    click(screen.find(role="link", name="Team"))
    assert screen.url == "/team"
    assert screen.has(role="heading", name="Team")
    assert marked(screen) == ["Team"]


def test_a_project_keeps_projects_marked():
    screen = render(App(), url="/projects")
    click(screen.find(text="Beacon"))
    assert screen.url == "/projects/beacon"
    assert screen.has(role="heading", name="Beacon")
    assert marked(screen) == ["Projects"]


def test_an_unknown_address_gets_the_404_page():
    screen = render(App(), url="/reports")
    assert screen.has(role="heading", name="Page not found")
    assert screen.has(text="Nothing lives at /reports. It may have moved, or the link has a typo.")
    assert marked(screen) == []
    click(screen.find(role="link", name="Go to the overview"))
    assert screen.url == "/"


def test_an_unknown_project_gets_the_404_page():
    screen = render(App(), url="/projects/zeppelin")
    assert screen.has(role="heading", name="Page not found")
    assert marked(screen) == ["Projects"]


def test_the_change_of_page_is_read_out():
    screen = render(App())
    click(screen.find(role="link", name="Projects"))
    assert screen.find(css="[aria-live]").text == "Projects page"
