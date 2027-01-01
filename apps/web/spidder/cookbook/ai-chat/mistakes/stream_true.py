from spidder import component, post, button, div, p


@component
def Chat():
    ask, asking, error, answer = post("/api/chat", stream=True)
    return div(
        p(answer),
        button("Ask", on_click=lambda: ask({"messages": []})),
    )
