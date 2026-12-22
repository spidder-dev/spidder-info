from spidder import component, js, state
from spidder.ui import Switch


@js("https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@eafa55e54820e2bc18e3065742016f71bdf5a37d/apps/web/spidder/cookbook/remember-settings/storage.js", name="saveJson")
def save_json(key: str, value: dict) -> bool: ...


@component
def Preferences():
    prefs, set_prefs = state({"sounds": False})
    save_json("orbit.preferences.v1", prefs)
    return Switch(prefs["sounds"], on_change=lambda on: set_prefs({"sounds": on}), label="Sounds")
