from spidder import component, post, div, button, p, progress, ul, li


@component
def ImportCustomers():
    # steps starts as [] and gains one dict for each line the server sends.
    start, importing, error, steps = post("/api/customers/import", stream="jsonl")

    done = steps[-1]["done"] if steps else 0
    total = steps[-1]["total"] if steps else 0
    problems = [step for step in steps if step["problem"]]

    if error:
        status = f"Stopped after {done} of {total}: {error}"
    elif importing:
        status = f"{done} of {total} customers" if steps else "Starting…"
    elif steps and done == total:
        status = f"Done: {total - len(problems)} imported, {len(problems)} left out"
    elif steps:
        status = f"Stopped after {done} of {total}"
    else:
        status = "200 customers, ready to import"

    return div(
        p(status, aria_live="polite", className="text-amber-300" if error else "text-zinc-200"),
        progress(
            value=done,
            max=total or 1,
            aria_label="Customers imported",
            className="h-2 w-full bg-white/10 [&::-webkit-progress-bar]:bg-white/10 "
            "[&::-webkit-progress-value]:bg-red-600 [&::-moz-progress-bar]:bg-red-600",
        ),
        ul(
            [li(f"Row {step['done']}: {step['problem']}", key=step["done"]) for step in problems],
            className="flex flex-col gap-1 text-xs text-amber-300",
        ),
        button("Stop", on_click=start.cancel, className="self-start rounded-lg border border-white/20 px-4 py-2 text-white")
        if importing
        else button(
            "Import again" if steps else "Import",
            on_click=lambda: start(),
            className="self-start rounded-lg bg-red-600 px-4 py-2 text-white",
        ),
        className="flex w-[26rem] max-w-full flex-col gap-3 text-sm",
    )
