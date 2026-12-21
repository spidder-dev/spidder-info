"""Load a list from an API.

Placeholder rows while the first load runs, an error with a Retry button if
it fails, and a Refresh button that keeps the list on screen while it reloads.
"""

from spidder import component, fetch, div, p, span, ul, li
from spidder.ui import Avatar, Badge, Button, Card, Icon, Skeleton

TONES = {"Paid": "green", "Pending": "amber", "Refunded": "slate"}


def money(cents: int) -> str:
    return f"${cents / 100:,.2f}"


@component
def OrderRow(order: dict):
    return li(
        className="flex items-center gap-3 py-3",
        children=[
            Avatar(order["customer"], size="sm"),
            div(
                className="min-w-0 flex-1",
                children=[
                    p(order["customer"], className="truncate text-sm font-medium text-zinc-900"),
                    p(f"#{order['id']} · {order['placed']}", className="text-xs text-zinc-500"),
                ],
            ),
            div(
                className="flex flex-col items-end gap-1",
                children=[
                    span(money(order["total"]), className="text-sm font-medium tabular-nums text-zinc-900"),
                    Badge(order["status"], tone=TONES.get(order["status"], "slate")),
                ],
            ),
        ],
    )


@component
def LoadingRow():
    return li(
        className="flex items-center gap-3 py-3",
        children=[
            Skeleton("2rem", "2rem", round=True),
            div(className="flex flex-1 flex-col gap-2", children=[Skeleton("40%"), Skeleton("25%", "0.75rem")]),
            Skeleton("3.5rem"),
        ],
    )


@component
def Orders():
    # A busy server or a dropped connection is tried twice more before it is an error.
    orders, loading, error, reload = fetch("/api/orders", retries=2)

    # Which of the four views to show. The view itself picks by it, below.
    if orders is None:
        phase = "failed" if error and not loading else "loading"
    else:
        phase = "list" if orders else "empty"

    if loading and orders is None:
        status = "Loading orders…"
    elif loading:
        status = "Refreshing…"
    elif error and orders is not None:
        status = f"Couldn't refresh ({error}). Showing the list from before."
    elif orders is not None:
        status = f"{len(orders)} orders"
    else:
        status = ""

    return Card(
        title="Recent orders",
        className="w-full max-w-md",
        children=[
            div(
                className="mb-2 flex items-center justify-between gap-3",
                children=[
                    p(
                        status,
                        aria_live="polite",
                        className="text-xs " + ("text-amber-700" if error else "text-zinc-500"),
                    ),
                    Button("Refresh", on_click=reload, variant="secondary", size="sm", loading=loading),
                ],
            ),
            ul(
                aria_hidden="true",
                className="divide-y divide-zinc-100",
                children=[LoadingRow(key=str(n)) for n in range(4)],
            )
            if phase == "loading"
            else div(
                role="alert",
                className="flex flex-col items-center gap-2 py-10 text-center",
                children=[
                    span(Icon("error", size="lg"), className="text-red-500"),
                    p("Couldn't load the orders", className="text-sm font-semibold text-zinc-900"),
                    p(error, className="text-xs text-zinc-500"),
                    Button("Try again", on_click=reload, variant="secondary", size="sm", className="mt-2"),
                ],
            )
            if phase == "failed"
            else p("No orders yet.", className="py-10 text-center text-sm text-zinc-500")
            if phase == "empty"
            else ul(
                className="divide-y divide-zinc-100",
                children=[OrderRow(order, key=order["id"]) for order in orders],
            ),
        ],
    )
