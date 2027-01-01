from spidder import component, post, state, button, div, p


@component
def Chat():
    messages, set_messages = state([])

    def answered(whole: str):
        messages.append({"role": "assistant", "content": whole})

    ask, asking, error, answer = post("/api/chat", stream="text", then=answered)
    return div(
        [p(m["content"], key=i) for i, m in enumerate(messages)],
        button("Ask", on_click=lambda: ask({"messages": messages})),
    )
