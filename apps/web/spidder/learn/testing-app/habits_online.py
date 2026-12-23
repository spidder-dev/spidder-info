from spidder import component, state, fetch, post, form, input, button, ul, p

from habits import Panel, HabitRow


@component
def HabitsOnline():
    habits, loading, error, reload = fetch("/api/habits")
    name, set_name = state("")
    add, adding, add_error = post("/api/habits", then=lambda created: (set_name(""), reload()))
    mark, marking, mark_error = post("/api/habits/done", then=lambda answer: reload())

    return Panel(
        "Today",
        f"{len([h for h in habits if h['done']])} of {len(habits)} habits done"
        if habits
        else ("Loading..." if loading else "No habits yet."),
        children=[
            form(
                input(
                    value=name,
                    aria_label="New habit",
                    placeholder="Stretch for 5 minutes",
                    on_input=set_name,
                    className="flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-sm text-white",
                ),
                button(
                    "Adding..." if adding else "Add",
                    type="submit",
                    disabled=adding or name.strip() == "",
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white disabled:opacity-40",
                ),
                on_submit=lambda: add({"name": name.strip()}),
                className="flex gap-2",
            ),
            p(f"Could not load your habits: {error}", role="alert", className="text-sm text-red-400") if error else None,
            p(f"Could not save: {add_error or mark_error}", role="alert", className="text-sm text-red-400")
            if add_error or mark_error
            else None,
            ul(
                [HabitRow(h, key=h["id"], on_check=lambda id: mark({"id": id})) for h in habits],
                className="flex flex-col gap-1.5",
            )
            if habits
            else None,
        ],
    )
