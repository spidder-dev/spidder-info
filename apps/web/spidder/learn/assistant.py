from spidder import component, state, post, div, form, input, button, p

SAMPLES = ["Why is the sky blue?", "How do spiders make silk?"]


@component
def Message(who: str, text: str):
    return p(
        text,
        className="max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 "
        + ("self-end bg-red-600 text-white" if who == "you" else "self-start bg-white/[0.07] text-zinc-100"),
    )


@component
def Assistant():
    messages, set_messages = state([])
    question, set_question = state("")

    def add(who: str, text: str):
        set_messages(messages + [{"who": who, "text": text}])

    # answer starts as "" and grows while the server is still writing.
    ask, asking, error, answer = post(
        "/api/chat",
        stream="text",
        then=lambda whole: add("assistant", whole),
    )

    def send(text: str):
        add("you", text)
        set_question("")
        ask({"question": text})

    def stop():
        ask.cancel()
        add("assistant", f"{answer.strip()} (stopped)".strip())

    return div(
        div(
            [Message(m["who"], m["text"], key=i) for i, m in enumerate(messages)],
            aria_live="polite",
            className="flex flex-col gap-2",
        ),
        # The answer being written. It stays if the connection drops part-way.
        Message("assistant", answer or "Thinking…") if asking or (error and answer) else None,
        p(f"The answer stopped: {error}", role="alert", className="text-amber-300") if error else None,
        div(
            [
                button(
                    sample,
                    key=sample,
                    on_click=lambda: send(sample),
                    disabled=asking,
                    className="rounded-full border border-white/15 px-3 py-1 text-xs text-zinc-300 hover:border-white/30 disabled:opacity-40",
                )
                for sample in SAMPLES
            ],
            className="flex flex-wrap gap-2",
        ),
        form(
            input(
                value=question,
                on_input=set_question,
                placeholder="Ask something",
                aria_label="Your question",
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-white placeholder:text-zinc-500",
            ),
            button("Stop", type="button", on_click=stop, className="rounded-lg border border-white/20 px-4 py-2 text-white")
            if asking
            else button(
                "Ask",
                type="submit",
                disabled=question.strip() == "",
                className="rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-40",
            ),
            on_submit=lambda: send(question.strip()) if question.strip() and not asking else None,
            className="flex gap-2",
        ),
        className="flex w-[26rem] max-w-full flex-col gap-3 text-sm",
    )
