from spidder import component, state, merge_classes, div, p, span
from spidder.ui import Button, TextField

# A button's own classes, shortened: what the component sets.
OURS = "inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium bg-accent text-white hover:bg-accent-light"


@component
def MergeDemo():
    yours, set_yours = state("bg-emerald-600 rounded-full px-6")
    merged = merge_classes(OURS, yours)
    kept = merged.split()
    dropped = [c for c in OURS.split() if c not in kept]

    return div(
        TextField(yours, on_input=set_yours, label="Your className", placeholder="try p-4, text-lg, hover:bg-black"),
        div(
            p("ours", className="font-sans text-[11px] font-medium tracking-wider text-zinc-400 uppercase"),
            div(
                [
                    span(
                        c,
                        key=c,
                        className="rounded px-1.5 py-0.5 "
                        + ("bg-red-50 text-red-700 line-through" if c in dropped else "bg-zinc-100 text-zinc-700"),
                    )
                    for c in OURS.split()
                ],
                className="flex flex-wrap gap-1.5",
            ),
            p("merged", className="mt-2 font-sans text-[11px] font-medium tracking-wider text-zinc-400 uppercase"),
            p(merged, className="break-words text-zinc-900"),
            className="flex flex-col gap-2 rounded-xl bg-white p-4 font-mono text-xs ring-1 ring-zinc-950/10",
        ),
        p(
            f"{len(dropped)} of ours replaced: " + ", ".join(dropped) if dropped else "Nothing of ours is replaced: yours are only added.",
            className="text-sm text-zinc-500",
        ),
        div(
            span("Button(\"Save\", className=...)", className="font-mono text-xs text-zinc-500"),
            Button("Save", className=yours),
            className="flex items-center gap-4",
        ),
        className="flex w-[40rem] max-w-full flex-col gap-5",
    )
