from spidder import component, state, button, div, p, span
from spidder.ui import Button, Drawer, DrawerFooter, Icon, Switch, TextField

SHARE = [("copy", "Copy link"), ("mail", "Email"), ("download", "Download"), ("image", "Save image")]


@component
def DrawerDemo():
    editing, set_editing = state(False)
    sharing, set_sharing = state(False)
    name, set_name = state("Ada Lovelace")
    email, set_email = state("ada@example.com")
    public, set_public = state(True)
    note, set_note = state("")

    return div(
        className="flex flex-col items-center gap-4",
        children=[
            div(
                className="flex flex-wrap justify-center gap-3",
                children=[
                    Button("Edit profile", variant="secondary", icon="edit", on_click=lambda: set_editing(True)),
                    Button("Share", variant="secondary", icon="upload", on_click=lambda: set_sharing(True)),
                ],
            ),
            p(note if note else "A side panel, and a floating sheet from the bottom.", className="text-sm text-zinc-500"),
            Drawer(
                "Edit profile",
                description="Changes show on your public page.",
                on_close=lambda: set_editing(False),
                children=[
                    div(
                        className="flex flex-col gap-5 pb-6",
                        children=[
                            TextField(name, on_input=set_name, label="Name"),
                            TextField(email, on_input=set_email, label="Email", type="email"),
                            Switch(public, on_change=set_public, label="Public profile", description="Anyone with the link can see it."),
                        ],
                    ),
                    DrawerFooter(
                        children=[
                            Button("Cancel", variant="ghost", on_click=lambda: set_editing(False)),
                            Button("Save", on_click=lambda: (set_editing(False), set_note(f"Saved {name}."))),
                        ]
                    ),
                ],
            )
            if editing
            else None,
            Drawer(
                "Share",
                on_close=lambda: set_sharing(False),
                side="bottom",
                variant="floating",
                children=[
                    div(
                        className="grid grid-cols-4 gap-2",
                        children=[
                            button(
                                type="button",
                                on_click=lambda: (set_sharing(False), set_note(f"{label} picked.")),
                                className="flex flex-col items-center gap-2 rounded-2xl p-3 text-xs font-medium "
                                "text-zinc-600 transition hover:bg-zinc-950/[0.04] focus-visible:outline-3 "
                                "focus-visible:outline-offset-2 focus-visible:outline-accent/50",
                                children=[
                                    span(
                                        className="grid size-12 place-items-center rounded-full bg-zinc-100 text-zinc-700",
                                        children=[Icon(icon)],
                                    ),
                                    span(label),
                                ],
                            )
                            for icon, label in SHARE
                        ],
                    )
                ],
            )
            if sharing
            else None,
        ],
    )
