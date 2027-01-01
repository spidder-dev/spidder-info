from spidder import button, component, div, fetch, h1, p, post, span


@component
def Dish(dish, on_vote):
    vote, sending, error = post(f"/api/dishes/{dish['id']}/vote", then=lambda saved: on_vote())
    return div["flex items-center gap-3 rounded-lg border border-zinc-700 p-3"](
        span["flex-1"](dish["name"]),
        span["tabular-nums"](f"{dish['votes']} votes"),
        button["rounded-md bg-red-600 px-3 py-1 text-white hover:bg-red-500"](
            "Vote", on_click=lambda: vote(), disabled=sending
        ),
        p["text-red-400"](error, role="alert") if error else None,
    )


@component
def Lunch():
    dishes, loading, error, reload = fetch("/api/dishes")
    return div["mx-auto flex w-80 max-w-full flex-col gap-3 p-6"](
        h1["text-xl font-semibold"]("Where do we eat?"),
        p("Loading…") if loading and not dishes else None,
        p["text-red-400"](error, role="alert") if error else None,
        [Dish(dish, on_vote=reload, key=dish["id"]) for dish in dishes or []],
    )
