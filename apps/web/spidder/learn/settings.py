from spidder import component, state, div, p
from spidder.ui import Alert, Badge, Button, Card, Checkbox, Select, Stack, Switch, Tabs, TextField


@component
def Settings():
    tab, set_tab = state("Profile")
    name, set_name = state("Ada")
    theme, set_theme = state("System")
    newsletter, set_newsletter = state(True)
    alerts, set_alerts = state(False)
    saved, set_saved = state(False)

    return div(
        Stack(
            Tabs(["Profile", "Notifications"], tab, on_select=lambda t: set_tab(t)),
            Badge("saved" if saved else "unsaved", tone="green" if saved else "amber"),
            horizontal=True,
        ),
        Card(
            "Profile",
            Stack(
                TextField(name, on_input=lambda v: (set_name(v), set_saved(False)), label="Name"),
                Select(theme, ["System", "Light", "Dark"], on_change=lambda t: (set_theme(t), set_saved(False)), label="Theme"),
            ),
            description="How others see you.",
        )
        if tab == "Profile"
        else Card(
            "Notifications",
            Stack(
                Checkbox(newsletter, on_change=lambda c: (set_newsletter(c), set_saved(False)), label="Monthly newsletter"),
                Switch(alerts, on_change=lambda c: (set_alerts(c), set_saved(False)), label="Security alerts"),
            ),
        ),
        Alert("Saved", p(f"Thanks, {name}."), tone="success") if saved else None,
        Stack(
            Button("Save", on_click=lambda: set_saved(True)),
            Button("Reset", variant="secondary", on_click=lambda: (set_name("Ada"), set_theme("System"), set_saved(False))),
            horizontal=True,
            gap="sm",
        ),
        className="flex w-[26rem] max-w-full flex-col gap-4 text-zinc-900",
    )
