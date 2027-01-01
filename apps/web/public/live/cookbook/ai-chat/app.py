"""AI chat.

Ask a question and read the answer while it is still being written. Stop it
part-way, try again, start a new chat or go back to an old one: chats are
kept in the browser. The server is a small one of your own, which is where
the key to your AI provider belongs.
"""

from spidder import component, focus, post, saved_state, state, aside, button, div, form, h1, h2, header, input, li, p, span, ul
from spidder.ui import Button, Dialog

SAMPLES = ["Why is the sky blue?", "How do spiders make silk?", "Write a haiku about Python"]


def title_of(question: str) -> str:
    return question if len(question) <= 40 else question[:39].rstrip() + "…"


@component
def Message(who: str, text: str, stopped: bool = False):
    return div(
        span("You said: " if who == "user" else "Answer: ", className="sr-only"),
        p(
            text,
            className="whitespace-pre-wrap break-words text-sm leading-relaxed "
            + ("rounded-2xl bg-zinc-100 dark:bg-zinc-800 px-4 py-2.5 text-zinc-900 dark:text-zinc-100" if who == "user" else "text-zinc-800 dark:text-zinc-200"),
        ),
        p("You stopped this answer.", className="mt-1 text-xs text-zinc-500 dark:text-zinc-400") if stopped else None,
        className="max-w-[85%] self-end" if who == "user" else "max-w-full self-start",
    )


@component
def Chat():
    # Every chat, newest first: {"id": 1, "title": "…", "messages": [{"role": "user", "content": "…"}, …]}
    chats, set_chats = saved_state("ai-chat", [])
    # The chat on screen, or 0 for a new one, which joins the list with its first question.
    current, set_current = state(0)
    # The chat the last question was asked in: its answer goes there.
    asked, set_asked = state(0)
    question, set_question = state("")
    listing, set_listing = state(False)  # on a phone, the list takes the place of the chat
    deleting, set_deleting = state(False)

    open_chats = [c for c in chats if c["id"] == current]
    messages = open_chats[0]["messages"] if open_chats else []
    title = open_chats[0]["title"] if open_chats else "New chat"

    def add_answer(text: str, stopped: bool):
        answered = {"role": "assistant", "content": text, "stopped": stopped}
        set_chats([{**c, "messages": c["messages"] + [answered]} if c["id"] == asked else c for c in chats])

    # answer starts as "" and grows while the server is still writing.
    ask, asking, error, answer = post(
        "/api/chat",
        stream="text",
        then=lambda whole: add_answer(whole.strip(), False),
    )

    def send(text: str):
        said = messages + [{"role": "user", "content": text}]
        if current:
            set_chats([{**c, "messages": said} if c["id"] == current else c for c in chats])
            set_asked(current)
        else:
            new = max([c["id"] for c in chats] + [0]) + 1
            set_chats([{"id": new, "title": title_of(text), "messages": said}] + chats)
            set_current(new)
            set_asked(new)
        set_question("")
        # The whole chat goes each time: the model remembers nothing between requests.
        ask({"messages": said})
        focus("question")

    def stop():
        ask.cancel()
        if answer.strip():
            add_answer(answer.strip(), True)
        focus("question")

    def try_again():
        # The chat up to the last question, without the answer it got, if it got one.
        kept = messages[:-1] if messages[-1]["role"] == "assistant" else messages
        set_chats([{**c, "messages": kept} if c["id"] == current else c for c in chats])
        set_asked(current)
        ask({"messages": kept})
        focus("question")

    def show(id: int):
        if asking:
            stop()
        set_current(id)
        set_listing(False)
        focus("question")

    def delete_chat():
        ask.cancel()
        set_chats([c for c in chats if c["id"] != current])
        set_current(0)
        set_deleting(False)
        focus("question")

    here = asked == current
    writing = asking and here
    # The last question has no answer: the request failed, was stopped early, or the page was reloaded.
    unanswered = len(messages) > 0 and messages[-1]["role"] == "user" and not writing

    return div(
        aside(
            div(
                h2("Chats", className="text-sm font-semibold text-zinc-950 dark:text-zinc-50"),
                Button("New chat", on_click=lambda: show(0), variant="secondary", size="sm"),
                className="flex h-14 shrink-0 items-center justify-between gap-2 px-4",
            ),
            ul(
                [
                    li(
                        button(
                            chat["title"],
                            type="button",
                            on_click=lambda: show(chat["id"]),
                            aria_current="true" if chat["id"] == current else None,
                            className="w-full cursor-pointer truncate rounded-lg px-3 py-2 text-left text-sm "
                            "focus-visible:outline-2 focus-visible:outline-accent "
                            + (
                                "bg-zinc-200/70 dark:bg-zinc-800 font-medium text-zinc-950 dark:text-zinc-50"
                                if chat["id"] == current
                                else "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/40 dark:hover:bg-zinc-800/60"
                            ),
                        ),
                        key=chat["id"],
                    )
                    for chat in chats
                ],
                className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 pb-3",
            )
            if chats
            else p("Your chats will be listed here.", className="px-4 text-sm text-zinc-500 dark:text-zinc-400"),
            className=("flex" if listing else "hidden")
            + " w-full shrink-0 flex-col bg-zinc-50 dark:bg-zinc-950/40 md:flex md:w-56 md:border-r md:border-zinc-100 md:dark:border-zinc-800",
        ),
        div(
            header(
                div(Button("Chats", on_click=lambda: set_listing(True), variant="secondary", size="sm"), className="md:hidden"),
                h1(title, className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50"),
                Button("Delete", on_click=lambda: set_deleting(True), variant="ghost", size="sm") if open_chats else None,
                className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 px-4 sm:px-6",
            ),
            # flex-col-reverse starts this box at its bottom and keeps it there as the answer grows,
            # until the reader scrolls up.
            div(
                div(
                    [Message(m["role"], m["content"], stopped=m.get("stopped", False), key=i) for i, m in enumerate(messages)],
                    # The answer being written. It is read out once, when it is whole, and not word by word.
                    div(Message("assistant", answer or "Thinking…"), aria_live="off") if writing or (unanswered and here and error and answer) else None,
                    div(
                        p(
                            f"The answer didn't finish: {error}." if here and error else "This question has no answer yet.",
                            role="alert" if here and error else None,
                            className="text-sm " + ("text-red-600 dark:text-red-400" if here and error else "text-zinc-500 dark:text-zinc-400"),
                        ),
                        Button("Try again", on_click=try_again, variant="secondary", size="sm"),
                        className="flex flex-wrap items-center gap-3",
                    )
                    if unanswered
                    else None,
                    Button("Try again", on_click=try_again, variant="ghost", size="sm", className="-ml-3")
                    if messages and not unanswered and not writing
                    else None,
                    role="log",
                    aria_label="Messages",
                    className="flex flex-col gap-5 px-4 py-5 sm:px-6",
                )
                if messages
                else div(
                    p("What would you like to know?", className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"),
                    div(
                        [Button(sample, key=sample, on_click=lambda: send(sample), variant="secondary", size="sm") for sample in SAMPLES],
                        className="flex flex-wrap justify-center gap-2",
                    ),
                    className="m-auto flex flex-col items-center gap-4 px-4 text-center",
                ),
                tabindex="0",
                aria_label="Conversation",
                role="region",
                className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            ),
            form(
                input(
                    id="question",
                    value=question,
                    on_input=set_question,
                    placeholder="Ask anything",
                    aria_label="Your question",
                    autocomplete="off",
                    className="h-10 min-w-0 flex-1 rounded-xl bg-white dark:bg-zinc-900 px-3.5 text-base sm:text-sm text-zinc-950 dark:text-zinc-50 ring-1 ring-zinc-950/10 "
                    "dark:ring-white/15 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-2 focus:outline-accent",
                ),
                Button("Stop", on_click=stop, variant="secondary", className="h-10")
                if writing
                else Button("Send", type="submit", disabled=question.strip() == "", className="h-10"),
                on_submit=lambda: send(question.strip()) if question.strip() and not asking else None,
                className="flex shrink-0 gap-2 border-t border-zinc-100 dark:border-zinc-800 p-3 sm:px-6 sm:py-4",
            ),
            className=("hidden" if listing else "flex") + " min-w-0 flex-1 flex-col md:flex",
        ),
        Dialog(
            "Delete this chat?",
            lambda: set_deleting(False),
            div(
                Button("Cancel", variant="secondary", on_click=lambda: set_deleting(False)),
                Button("Delete", variant="danger", on_click=delete_chat),
                className="flex justify-end gap-2",
            ),
            description="It is removed from this browser, and can't be brought back.",
            size="sm",
            tone="danger",
        )
        if deleting
        else None,
        className="flex h-[34rem] max-h-[calc(100dvh-3rem)] w-full max-w-3xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 "
        "shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10",
    )
