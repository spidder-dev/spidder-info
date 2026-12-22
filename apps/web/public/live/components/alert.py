from spidder import component, state, div, p
from spidder.ui import Alert, Button


@component
def AlertDemo():
    saved, set_saved = state(True)

    return div(
        className="flex w-[26rem] max-w-full flex-col gap-3",
        children=[
            Alert("Heads up", children=p("A new version is available.")),
            Alert(
                "Saved",
                tone="success",
                on_close=lambda: set_saved(False),
                children=p("Your changes are live."),
            )
            if saved
            else None,
            Button("Show it again", variant="ghost", on_click=lambda: set_saved(True)) if not saved else None,
            Alert("Storage almost full", tone="warning", children=p("You have used 90% of your space.")),
            Alert("Payment failed", tone="error", children=p("Check your card details.")),
        ],
    )
