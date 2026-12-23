from typing import Callable

from spidder import component, state, unique_id, focus, div, form, input, label, span, button, ul, li

TABS = ["Profile", "Team"]


@component
def Field(name: str, value: str, on_input: Callable[[str], None], error: str = ""):
    field = unique_id("field")
    error_id = f"{field}-error"
    return div(
        label(name, for_=field, className="text-xs text-zinc-400"),
        input(
            id=field,
            value=value,
            on_input=on_input,
            aria_invalid="true" if error else None,
            aria_describedby=error_id if error else None,
            className="rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-sm text-white",
        ),
        span(error, id=error_id, className="text-xs text-red-400") if error else None,
        className="flex flex-col gap-1",
    )


@component
def Profile():
    name, set_name = state("")
    email, set_email = state("")
    return div(
        Field("Name", name, set_name, error="" if name.strip() else "Enter your name"),
        Field("Email", email, set_email, error="" if "@" in email else "An email has an @ in it"),
        className="flex flex-col gap-3",
    )


@component
def Team():
    new_member = unique_id("new-member")
    members, set_members = state(["Asha", "Ben", "Chen"])
    text, set_text = state("")
    return div(
        ul(
            [
                li(
                    span(m),
                    button(
                        "Remove",
                        aria_label=f"Remove {m}",
                        on_click=lambda: (set_members([x for x in members if x != m]), focus(new_member)),
                        className="rounded-md px-2 py-0.5 text-xs text-zinc-400 hover:text-white",
                    ),
                    key=m,
                    className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-1.5 text-sm text-zinc-200",
                )
                for m in members
            ],
            className="flex flex-col gap-1.5",
        ),
        form(
            input(
                id=new_member,
                value=text,
                on_input=set_text,
                aria_label="New member",
                placeholder="Add someone, press Enter",
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-sm text-white placeholder:text-zinc-500",
            ),
            button("Add", type="submit", className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white"),
            className="flex gap-2",
            on_submit=lambda: (set_members(members + [text]), set_text("")) if text and text not in members else None,
        ),
        className="flex flex-col gap-2",
    )


@component
def Account():
    tabs = unique_id("tabs")
    selected, set_selected = state(0)
    return div(
        div(
            [
                button(
                    name,
                    key=name,
                    id=f"{tabs}-{i}",
                    role="tab",
                    aria_selected="true" if i == selected else "false",
                    aria_controls=f"{tabs}-panel-{i}",
                    tabindex="0" if i == selected else "-1",
                    on_click=lambda: set_selected(i),
                    on_keydown=lambda key: (
                        set_selected((i + 1) % len(TABS)),
                        focus(f"{tabs}-{(i + 1) % len(TABS)}"),
                    ) if key == "ArrowRight" else (
                        set_selected((i - 1) % len(TABS)),
                        focus(f"{tabs}-{(i - 1) % len(TABS)}"),
                    ) if key == "ArrowLeft" else None,
                    className="flex-1 rounded-md px-3 py-1.5 text-sm "
                    + ("bg-white text-zinc-900" if i == selected else "text-zinc-400 hover:text-white"),
                )
                for i, name in enumerate(TABS)
            ],
            role="tablist",
            aria_label="Account",
            className="flex gap-1 rounded-lg border border-white/10 p-1",
        ),
        div(
            Profile(),
            id=f"{tabs}-panel-0",
            role="tabpanel",
            aria_labelledby=f"{tabs}-0",
            className="" if selected == 0 else "hidden",
        ),
        div(
            Team(),
            id=f"{tabs}-panel-1",
            role="tabpanel",
            aria_labelledby=f"{tabs}-1",
            className="" if selected == 1 else "hidden",
        ),
        className="flex w-[22rem] max-w-full flex-col gap-4",
    )
