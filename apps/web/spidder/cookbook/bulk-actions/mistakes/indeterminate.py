from spidder import component, state, div, input, label

TICKETS = [{"id": 481, "subject": "Can't reset my password"}, {"id": 480, "subject": "Invoice shows the wrong VAT number"}]


@component
def Inbox():
    selected, set_selected = state(set())
    some = 0 < len(selected) < len(TICKETS)
    return div(children=[
        label(children=[
            input(type="checkbox", checked=len(selected) == len(TICKETS), indeterminate=some,
                  on_change=lambda on: set_selected({t["id"] for t in TICKETS} if on else set())),
            "Select all",
        ]),
    ])
