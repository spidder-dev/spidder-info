from spidder import component, state, div, ul, li, button, span


@component
def KeyedRows():
    rows, set_rows = state([1, 2, 3, 4, 5, 6, 7, 8])

    return div(
        div(
            button(
                "Swap 2 and 4",
                className="sp-live-btn",
                on_click=lambda: set_rows(
                    [rows[0], rows[3], rows[2], rows[1]]
                    + [n for n in rows if n not in [rows[0], rows[1], rows[2], rows[3]]]
                ),
            )
            # Python would raise IndexError below four rows, so the button leaves.
            if len(rows) >= 4
            else None,
            button(
                "Last to front",
                className="sp-live-btn",
                on_click=lambda: set_rows([rows[-1]] + [n for n in rows if n != rows[-1]]),
            ),
            button(
                "Reverse",
                className="sp-live-btn",
                on_click=lambda: set_rows(list(reversed(rows))),
            ),
            button(
                "Remove first",
                className="sp-live-btn",
                on_click=lambda: set_rows([n for n in rows if n != rows[0]]),
            ),
            button(
                "Sort",
                className="sp-live-btn",
                on_click=lambda: set_rows(sorted(rows)),
            ),
            button(
                "Reset",
                className="sp-live-btn",
                on_click=lambda: set_rows([1, 2, 3, 4, 5, 6, 7, 8]),
            ),
            className="flex flex-wrap gap-2",
        ),
        span("The list is empty.", className="text-sm text-zinc-500") if not rows else ul(
            [
                li(
                    span(f"Row {n}"),
                    span(f"key={n}", className="sp-live-key"),
                    className="sp-live-row",
                )
                for n in rows
            ],
            className="sp-live-rows",
        ),
        className="flex flex-col gap-4",
    )
