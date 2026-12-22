from spidder import component, state, div, input, li, ul

TICKETS = [{"id": 481, "subject": "Can't reset my password"}, {"id": 480, "subject": "Invoice shows the wrong VAT number"}]


@component
def Inbox():
    selected, set_selected = state(set())

    def pick(id: int, on: bool):
        if on:
            selected.add(id)
        else:
            selected.discard(id)
        set_selected(selected)

    return ul([
        li(input(type="checkbox", checked=t["id"] in selected, on_change=lambda on: pick(t["id"], on), aria_label=t["subject"]), key=t["id"])
        for t in TICKETS
    ])
