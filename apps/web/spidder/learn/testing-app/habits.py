from typing import Callable

from spidder import component, state, after, div, h2, p, span, button, ul, li


@component
def Panel(title: str, subtitle: str, children=None):
    return div(
        h2(title, className="text-lg font-semibold text-white"),
        p(subtitle, className="text-xs text-zinc-400"),
        div(children, className="mt-4 flex flex-col gap-3"),
        className="w-[22rem] max-w-full rounded-2xl border border-white/10 bg-zinc-900 p-5",
    )


@component
def Streak(days: int, done: bool):
    return span(
        f"{days} day streak",
        className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300"
        if done
        else "rounded-full bg-white/5 px-2 py-0.5 text-xs text-zinc-400",
    )


@component
def HabitRow(habit: dict, on_check: Callable[[int], None]):
    return li(
        span(habit["name"], className="text-zinc-500 line-through" if habit["done"] else "text-zinc-200"),
        div(
            Streak(habit["streak"], habit["done"]),
            button(
                "Done",
                aria_label=f"Mark {habit['name']} done",
                className="rounded-md bg-red-600 px-2 py-0.5 text-xs text-white disabled:opacity-30",
                disabled=habit["done"],
                on_click=lambda: on_check(habit["id"]),
            ),
            className="flex items-center gap-2",
        ),
        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-3 py-2 text-sm",
    )


@component
def Cheer(text: str, on_done: Callable[[], None]):
    after(3, lambda: on_done())
    return p(text, role="status", className="text-sm text-emerald-300")


@component
def Habits():
    habits, set_habits = state([
        {"id": 1, "name": "Read 10 pages", "streak": 4, "done": False},
        {"id": 2, "name": "Walk outside", "streak": 12, "done": True},
        {"id": 3, "name": "Practise Python", "streak": 0, "done": False},
    ])
    show_all, set_show_all = state(True)
    cheering, set_cheering = state(False)

    return Panel(
        "Today",
        f"{len([h for h in habits if h['done']])} of {len(habits)} habits done",
        children=[
            div(
                button(
                    "Show remaining" if show_all else "Show all",
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300",
                    on_click=lambda: set_show_all(not show_all),
                ),
                button(
                    "New day",
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300",
                    on_click=lambda: set_habits([{**h, "done": False} for h in habits]),
                ),
                className="flex gap-2 text-xs",
            ),
            ul(
                [
                    HabitRow(
                        h,
                        key=h["id"],
                        on_check=lambda id: (
                            set_habits(
                                [{**x, "done": True, "streak": x["streak"] + 1} if x["id"] == id else x for x in habits]
                            ),
                            set_cheering(True),
                        ),
                    )
                    for h in habits
                    if show_all or not h["done"]
                ],
                className="flex flex-col gap-1.5",
            ),
            Cheer("Nice! Your streak grew.", on_done=lambda: set_cheering(False)) if cheering else None,
            p("Everything is done. See you tomorrow.", className="text-sm text-emerald-300")
            if not [h for h in habits if not h["done"]]
            else None,
        ],
    )
