from spidder import component, state, div, label, span, select, option, input, textarea, p


@component
def Order():
    size, set_size = state("M")
    qty, set_qty = state(1)
    gift, set_gift = state(False)
    note, set_note = state("")

    return div(
        label(
            span("Size"),
            select(
                option("Small", value="S"),
                option("Medium", value="M"),
                option("Large", value="L"),
                value=size,
                on_change=lambda s: set_size(s),
                className="rounded-lg border border-white/15 bg-zinc-900 px-2 py-1 text-white",
            ),
            className="flex items-center justify-between gap-3",
        ),
        label(
            span("Quantity"),
            input(
                type="number",
                min="1",
                max="9",
                value=qty,
                on_input=lambda n: set_qty(n),
                className="w-20 rounded-lg border border-white/15 bg-zinc-900 px-2 py-1 text-white",
            ),
            className="flex items-center justify-between gap-3",
        ),
        label(
            input(type="checkbox", checked=gift, on_change=lambda c: set_gift(c), className="accent-red-600"),
            span("Gift wrap"),
            className="flex items-center gap-2",
        ),
        textarea(
            value=note,
            rows=2,
            placeholder="A note for the courier",
            on_input=lambda t: set_note(t),
            className="rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-white placeholder:text-zinc-500",
        ),
        p(f"{len(note)} characters", className="text-right text-xs text-zinc-500"),
        p(
            "Enter a quantity" if qty is None else f"{qty} × size {size}",
            className="font-mono text-base text-white",
        ),
        p("Gift wrapped" if gift else "No gift wrap", className="text-xs text-zinc-400"),
        className="flex w-[22rem] max-w-full flex-col gap-3 text-sm text-zinc-300",
    )
