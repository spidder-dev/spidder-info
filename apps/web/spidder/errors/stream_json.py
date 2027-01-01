from spidder import button, component, div, p, post


@component
def Summary():
    write, writing, error, summary = post("/api/summary", stream="json")
    return div(button("Summarise", on_click=lambda: write()), p(summary))
