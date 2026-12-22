from spidder import component, state, button, li, span, ul

ITEMS = [{"id": "mug", "name": "Stoneware mug", "price": 1800, "quantity": 2}]


@component
def Cart():
    items, set_items = state(ITEMS)

    def more(item: dict):
        item["quantity"] += 1
        set_items(items)

    return ul([
        li(span(f"{item['name']} × {item['quantity']}"), button("One more", on_click=lambda: more(item)), key=item["id"])
        for item in items
    ])
