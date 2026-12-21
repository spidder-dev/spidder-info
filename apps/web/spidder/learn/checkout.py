from spidder import component, state, div, p, ul, li, span, button, input, label

FREE_SHIPPING_FROM = 50

ITEMS = [
    {"name": "Green tea", "price": 6.5, "qty": 2, "heavy": False},
    {"name": "Teapot", "price": 24.0, "qty": 1, "heavy": True},
    {"name": "Honey", "price": 8.0, "qty": 0, "heavy": False},
]


@component
def Checkout():
    items, set_items = state(ITEMS)
    code, set_code = state("")
    express, set_express = state(False)

    # One block: a running total and a count, worked out with a for loop.
    subtotal = 0
    heavy = 0
    for item in items:
        subtotal += item["price"] * item["qty"]
        if item["heavy"]:
            heavy += item["qty"]

    # The code someone typed, matched against the ones there are.
    discount = 0
    note = ""
    match code.strip().upper():
        case "":
            note = "No code"
        case "TEA10":
            discount = round(subtotal * 0.10, 2)
            note = "10% off"
        case "SAVE5" if subtotal >= 20:
            discount = 5
            note = "5 off"
        case "SAVE5":
            note = "SAVE5 needs 20 in the cart"
        case other:
            note = f"{other} isn't a code"

    # Shipping, set again as each rule applies.
    shipping = 0 if subtotal - discount >= FREE_SHIPPING_FROM else 4.99
    if express:
        shipping += 9
    shipping += 2 * heavy

    total = subtotal - discount + shipping

    # Functions of the component's own. This one changes state, so it is a handler...
    def change(name, by):
        set_items([{**i, "qty": max(0, i["qty"] + by)} if i["name"] == name else i for i in items])

    # ...and this one only works a value out, so the view can call it.
    def money(amount):
        return f"{amount:.2f}"

    return div(
        className="flex w-[26rem] max-w-full flex-col gap-4 text-sm",
        children=[
            ul(
                className="divide-y divide-white/10",
                children=[
                    li(
                        className="flex items-center gap-2 py-2",
                        children=[
                            span(item["name"], className="flex-1"),
                            button(
                                "−",
                                aria_label=f"One less {item['name']}",
                                on_click=lambda: change(item["name"], -1),
                                className="size-7 rounded-md border border-white/15 text-white hover:bg-white/10",
                            ),
                            span(f"{item['qty']} × {money(item['price'])}", className="w-24 text-center font-mono"),
                            button(
                                "+",
                                aria_label=f"One more {item['name']}",
                                on_click=lambda: change(item["name"], 1),
                                className="size-7 rounded-md border border-white/15 text-white hover:bg-white/10",
                            ),
                        ],
                        key=item["name"],
                    )
                    for item in items
                ],
            ),
            div(
                className="flex items-center gap-3",
                children=[
                    input(
                        value=code,
                        on_input=set_code,
                        placeholder="Code: TEA10 or SAVE5",
                        aria_label="Discount code",
                        className="w-44 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-white placeholder:text-zinc-500",
                    ),
                    span(note, className="text-zinc-400"),
                ],
            ),
            label(
                className="flex items-center gap-2 text-zinc-300",
                children=[input(type="checkbox", checked=express, on_change=set_express), "Express delivery (+9.00)"],
            ),
            p(
                f"Subtotal {money(subtotal)} − discount {money(discount)} + shipping {money(shipping)}",
                className="font-mono text-zinc-400",
            ),
            p(f"Total {money(total)}", className="font-mono text-base text-white"),
        ],
    )
