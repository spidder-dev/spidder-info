from spidder import button, component, div, p, post


@component
def Summary():
    write, writing, error, summary, progress = post("/api/summary", stream="text")
    return div(button("Summarise", on_click=lambda: write()), p(f"{progress}%"), p(summary))
