from spidder import component, div
from spidder.ui import Accordion

FAQ = [
    {
        "title": "What is spidder?",
        "content": "A Python UI framework: you write components in Python, and spidder compiles them "
        "to a small JavaScript file that updates only the parts of the page that change.",
    },
    {
        "title": "Do I need to know JavaScript?",
        "content": "No. Components, state and events are all Python.\n\nWhen you do need a browser API, "
        "@js lets you write a few lines of JavaScript and call them from Python.",
    },
    {
        "title": "Can I use it with my own CSS?",
        "content": "Yes. spidder ships with Tailwind, and className accepts any class you like.",
    },
]

PLANS = [
    {"title": "Can I change plans later?", "content": "Any time, from Settings. Changes apply from your next bill."},
    {"title": "Is there a free trial?", "content": "Every paid plan starts with 14 days free. No card needed."},
    {"title": "How do refunds work?", "content": "Cancel within 30 days and we refund the full amount."},
]


@component
def AccordionDemo():
    return div(
        className="grid w-full max-w-3xl gap-10 md:grid-cols-2",
        children=[
            Accordion(FAQ, default_open=["What is spidder?"]),
            Accordion(PLANS, variant="cards", multiple=True),
        ],
    )
