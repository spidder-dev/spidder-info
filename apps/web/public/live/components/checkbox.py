from spidder import component, state, div, p
from spidder.ui import Checkbox


@component
def CheckboxDemo():
    terms, set_terms = state(False)
    news, set_news = state(True)

    return div(
        className="flex flex-col gap-4",
        children=[
            Checkbox(terms, on_change=set_terms, label="I accept the terms"),
            Checkbox(
                news,
                on_change=set_news,
                label="Send me product news",
                description="One email a month. Unsubscribe at any time.",
            ),
            Checkbox(True, on_change=set_terms, label="Terms accepted", disabled=True),
            Checkbox(
                False,
                on_change=set_news,
                label="Beta features",
                description="Not available on your plan.",
                disabled=True,
            ),
            p("Ready to sign up." if terms else "Accept the terms to continue.", className="text-sm text-zinc-500 dark:text-zinc-400"),
        ],
    )
