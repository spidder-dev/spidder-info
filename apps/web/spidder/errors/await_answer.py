from spidder import button, component, div, p, state


@component
def Summary():
    summary, set_summary = state("")

    async def write():
        set_summary(await ask_server("/api/summary"))

    return div(button("Summarise", on_click=write), p(summary))
