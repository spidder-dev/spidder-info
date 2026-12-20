from spidder import component, state, div, p
from spidder.ui import Tabs

TEXT = {
    "Overview": "A summary of the project.",
    "Activity": "Three commits today.",
    "Settings": "Name, visibility and members.",
}


@component
def TabsDemo():
    tab, set_tab = state("Overview")

    return div(
        className="flex w-[24rem] max-w-full flex-col gap-6",
        children=[
            Tabs(
                ["Overview", "Activity", "Settings"],
                selected=tab,
                on_select=set_tab,
                children=[p(TEXT[tab], className="text-sm text-zinc-700")],
            ),
            Tabs(
                ["Overview", "Activity", "Settings"],
                selected=tab,
                on_select=set_tab,
                variant="underline",
                children=[p(TEXT[tab], className="text-sm text-zinc-700")],
            ),
        ],
    )
