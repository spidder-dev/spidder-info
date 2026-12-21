from spidder import component, state, div, form, input, button, ul, li, p, span

START = {"milk": 2, "eggs": 12, "tea": 1}


def apply(items, words):
    """Run one command on the list: the new list, and an event saying what happened."""
    mine = dict(items)
    match words:
        case []:
            return items, {"type": "error", "message": "Type a command first"}
        case ["add", name]:
            mine[name] = mine.get(name, 0) + 1
            return mine, {"type": "added", "name": name, "qty": 1}
        case ["add", name, qty] if qty.isdigit():
            mine[name] = mine.get(name, 0) + int(qty)
            return mine, {"type": "added", "name": name, "qty": int(qty)}
        case ["remove" | "rm", name] if name in mine:
            del mine[name]
            return mine, {"type": "removed", "name": name}
        case ["remove" | "rm", name]:
            return items, {"type": "error", "message": f"There is no {name}"}
        case ["rename", old, "to", new] if old in mine:
            mine[new] = mine.pop(old)
            return mine, {"type": "renamed", "old": old, "new": new}
        case ["clear"]:
            return {}, {"type": "cleared", "count": len(items)}
        case [verb, *rest]:
            return items, {"type": "error", "message": f"Unknown: {verb} ({len(rest)} more words)"}


def describe(event):
    """One line for the log, from the event's shape."""
    match event:
        case {"type": "added", "name": name, "qty": 1}:
            return f"Added {name}"
        case {"type": "added", "name": name, "qty": qty}:
            return f"Added {qty} × {name}"
        case {"type": "removed", "name": name}:
            return f"Removed {name}"
        case {"type": "renamed", "old": old, "new": new}:
            return f"Renamed {old} to {new}"
        case {"type": "cleared", "count": 0}:
            return "Nothing to clear"
        case {"type": "cleared", "count": n}:
            return f"Cleared {n} items"
        case {"type": "error", "message": message}:
            return f"⚠ {message}"


def receipt(items):
    """The list, a line at a time, then the total."""
    for name, qty in sorted(items.items()):
        yield f"{qty:>3} × {name}"
    yield from ["", f"{sum(items.values())} in all"]


@component
def Commands():
    items, set_items = state(START)
    log, set_log = state([])
    text, set_text = state("")

    # Grouped by how many: the keys stay ints, so they sort as numbers.
    by_qty = {}
    for name, qty in items.items():
        by_qty.setdefault(qty, []).append(name)

    def run():
        changed, event = apply(items, text.lower().split())
        set_items(changed)
        set_log([event, *log][:4])
        set_text("")

    return div(
        className="flex w-[30rem] max-w-full flex-col gap-4 text-sm",
        children=[
            form(
                on_submit=run,
                className="flex gap-2",
                children=[
                    input(
                        value=text,
                        on_input=set_text,
                        placeholder="add bread 2 · rm milk · rename tea to coffee · clear",
                        aria_label="Command",
                        className="flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-white placeholder:text-zinc-500",
                    ),
                    button("Run", type="submit", className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white"),
                ],
            ),
            div(
                className="grid grid-cols-2 gap-4",
                children=[
                    ul(
                        className="rounded-lg border border-white/10 p-3 font-mono whitespace-pre text-zinc-200",
                        children=[li(line, key=str(i)) for i, line in enumerate(receipt(items))],
                    ),
                    ul(
                        className="rounded-lg border border-white/10 p-3 text-zinc-300",
                        children=[
                            li(f"{qty}: {', '.join(names)}", key=str(qty))
                            for qty, names in sorted(by_qty.items())
                        ],
                    ),
                ],
            ),
            ul(
                className="space-y-1 text-zinc-400",
                children=[li(describe(event), key=str(i)) for i, event in enumerate(log)],
            )
            if log
            else p("Try a command. The log shows what happened.", className="text-zinc-500"),
        ],
    )
