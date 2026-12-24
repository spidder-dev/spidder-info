from spidder import component, state, div, p
from spidder.ui import RadioGroup

PLANS = [
    {"value": "hobby", "label": "Hobby", "description": "One project, community support."},
    {"value": "pro", "label": "Pro", "description": "Unlimited projects, email support."},
    {"value": "team", "label": "Team", "description": "Shared billing and roles."},
]


@component
def RadioGroupDemo():
    size, set_size = state("Medium")
    plan, set_plan = state("pro")
    shipping, set_shipping = state("standard")

    return div(
        className="flex w-full max-w-2xl flex-col gap-8",
        children=[
            div(
                className="flex flex-wrap gap-12",
                children=[
                    RadioGroup(["Small", "Medium", "Large"], size, on_change=set_size, label="Size"),
                    RadioGroup(
                        [
                            {"value": "standard", "label": "Standard", "description": "4–6 working days, free."},
                            {"value": "express", "label": "Express", "description": "Next working day, ₹99."},
                            {"value": "pickup", "label": "Pick up in store", "description": "Closed for the holidays.", "disabled": True},
                        ],
                        shipping,
                        on_change=set_shipping,
                        label="Delivery",
                    ),
                ],
            ),
            RadioGroup(PLANS, plan, on_change=set_plan, label="Plan", variant="cards", columns=3),
            p(f"{size}, {shipping} delivery, {plan} plan.", className="text-sm text-zinc-500 dark:text-zinc-400"),
        ],
    )
