from spidder import component, state, div, p
from spidder.ui import Alert, Button


@component
def AlertDemo():
    saved, set_saved = state(True)

    return div(
        className="flex w-[26rem] max-w-full flex-col gap-3",
        children=[
            Alert("Heads up", p("A new version is available.")),
            Alert("Saved", p("Your changes are live."), tone="success", on_close=lambda: set_saved(False))
            if saved
            else None,
            Button("Show it again", variant="ghost", on_click=lambda: set_saved(True)) if not saved else None,
            Alert("Storage almost full", p("You have used 90% of your space."), tone="warning"),
            Alert("Payment failed", p("Check your card details."), tone="error"),
        ],
    )
