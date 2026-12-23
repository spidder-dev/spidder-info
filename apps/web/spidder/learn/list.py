from spidder import component, state, div, h3, p, ul, li, span, button


@component
def Groceries():
    items, set_items = state([
        {"id": 1, "name": "Apples", "got": False},
        {"id": 2, "name": "Bread", "got": True},
        {"id": 3, "name": "Coffee", "got": False},
    ])
    next_id, set_next_id = state(4)

    return div(
        h3(f"Shopping list ({len(items)})", className="font-semibold text-white"),
        div(
            button(
                "Add milk",
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs text-white",
                on_click=lambda: set_items(items + [{"id": next_id, "name": f"Milk {next_id}", "got": False}]),
            ),
            button("New id", className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-zinc-300", on_click=lambda: set_next_id(next_id + 1)),
            button("Reverse", className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-zinc-300", on_click=lambda: set_items(list(reversed(items)))),
            button("Clear got", className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-zinc-300", on_click=lambda: set_items([i for i in items if not i["got"]])),
            className="flex flex-wrap gap-2",
        ),
        p("Nothing left to buy.", className="text-sm text-zinc-500") if not items else ul(
            [
                li(
                    span(item["name"], className="text-zinc-200"),
                    button(
                        "got it" if not item["got"] else "undo",
                        className="text-xs text-zinc-400 underline",
                        on_click=lambda: set_items([{**i, "got": not i["got"]} if i["id"] == item["id"] else i for i in items]),
                    ),
                    className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-sm",
                    key=item["id"],
                )
                for item in items
            ],
            className="flex flex-col gap-1.5",
        ),
        className="flex w-80 max-w-full flex-col gap-3",
    )
