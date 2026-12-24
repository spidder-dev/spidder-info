from spidder import component, state, div, p
from spidder.ui import Switch


@component
def SwitchDemo():
    dark, set_dark = state(False)
    alerts, set_alerts = state(True)

    return div(
        className="flex flex-col gap-4",
        children=[
            Switch(dark, on_change=set_dark, label="Dark mode"),
            Switch(
                alerts,
                on_change=set_alerts,
                label="Email alerts",
                description="Get an email when a build fails.",
            ),
            p("Dark mode is on." if dark else "Dark mode is off.", className="text-sm text-zinc-500 dark:text-zinc-400"),
            Switch(
                True,
                on_change=set_alerts,
                label="Single sign-on",
                description="Included in the Business plan.",
                disabled=True,
            ),
            Switch(False, on_change=set_dark, label="Audit log export", disabled=True),
        ],
    )
