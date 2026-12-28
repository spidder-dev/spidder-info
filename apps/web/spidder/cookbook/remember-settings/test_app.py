from spidder.testing import Screen, check, choose, click, render

from app import DEFAULTS, Preferences, clean


def on(screen: Screen, name: str) -> bool:
    return screen.find(role="switch", name=name).attr("aria-checked") == "true"


def status(screen: Screen) -> str:
    return screen.find(role="status").text


# Each test starts with nothing kept. Rendering again in the same test is the next visit.


def test_a_first_visit_uses_the_defaults():
    screen = render(Preferences())
    assert status(screen) == "Using the defaults."
    assert screen.find(label="Start page").value == "Inbox"
    assert screen.has(text="Nothing yet: change a setting.")
    assert screen.find(role="button", name="Reset to defaults").disabled


def test_every_save_says_what_was_saved_next_to_it():
    screen = render(Preferences())
    assert "Saved" not in screen.text
    check(screen.find(role="radio", name="Dark"))
    assert status(screen) == "Theme saved: Dark."
    # The mark sits by the section that changed: Appearance's heading, then Calendar and mail's.
    assert screen.text.index("Saved") < screen.text.index("Calendar and mail")
    click(screen.find(role="switch", name="Sounds"))
    assert status(screen) == "Sounds saved: on."
    assert screen.text.index("Saved") > screen.text.index("Calendar and mail")
    click(screen.find(role="switch", name="Sounds"))
    assert status(screen) == "Sounds saved: off."


def test_each_kind_of_control_saves_its_value():
    screen = render(Preferences())
    check(screen.find(role="radio", name="Dark"))
    click(screen.find(role="switch", name="Daily summary"))
    choose(screen.find(label="Start page"), "Calendar")
    assert '"theme": "dark"' in screen.text
    assert '"daily_summary": false' in screen.text
    assert '"start_page": "Calendar"' in screen.text


def test_it_comes_back_on_the_next_visit():
    screen = render(Preferences())
    choose(screen.find(label="Week starts on"), "Sunday")
    click(screen.find(role="switch", name="Sounds"))
    screen = render(Preferences())
    assert status(screen) == "Using your saved settings."
    assert screen.find(label="Week starts on").value == "Sunday"
    assert on(screen, "Sounds")
    assert screen.has(text="Week of Sun 20")


def test_values_that_no_longer_make_sense_are_replaced():
    old = clean({"theme": "sepia", "text_size": 40, "sounds": True, "layout": "grid"})
    assert old == {**DEFAULTS, "sounds": True}


def test_anything_that_isnt_settings_gives_the_defaults():
    assert clean(None) == DEFAULTS
    assert clean({"theme": 3, "start_page": "Home"}) == DEFAULTS
    assert clean({"density": "compact"})["density"] == "compact"


def test_reset_forgets_what_was_kept():
    screen = render(Preferences())
    choose(screen.find(label="Start page"), "Projects")
    reset = screen.find(role="button", name="Reset to defaults")
    assert not reset.disabled
    click(reset)
    assert status(screen) == "Back to the defaults."
    assert screen.find(label="Start page").value == "Inbox"
    assert screen.has(text="Nothing yet: change a setting.")
    assert status(render(Preferences())) == "Using the defaults."
