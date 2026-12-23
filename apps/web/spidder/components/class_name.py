from spidder import component, state, div, p
from spidder.ui import Badge, Button, Card, Stack, TextField


@component
def ClassNameDemo():
    email, set_email = state("")

    return div(
        Card(
            "As it comes",
            description="No className.",
            children=Stack(
                gap="sm",
                children=[
                    TextField(email, on_input=set_email, placeholder="you@example.com"),
                    Stack(horizontal=True, gap="sm", children=[Button("Subscribe"), Badge("New")]),
                ],
            ),
        ),
        Card(
            "Made yours",
            description="Each call adds a className.",
            className="p-8 ring-2 ring-amber-400",
            children=Stack(
                gap="sm",
                children=[
                    TextField(email, on_input=set_email, placeholder="you@example.com", className="h-12 rounded-full px-5"),
                    Stack(
                        horizontal=True,
                        gap="sm",
                        children=[
                            Button("Subscribe", className="bg-emerald-600 rounded-full px-6"),
                            Badge("New", tone="amber", className="uppercase tracking-wider"),
                        ],
                    ),
                ],
            ),
        ),
        p(
            "Both cards share one email state: type in either box.",
            className="text-sm text-zinc-500 sm:col-span-2",
        ),
        className="grid w-[40rem] max-w-full gap-4 sm:grid-cols-2",
    )
