from spidder import component, div, p
from spidder.ui import Badge, Button, Card, Stack


@component
def CardDemo():
    return div(
        className="grid w-[36rem] max-w-full gap-4 sm:grid-cols-2",
        children=[
            Card(
                "Starter",
                Stack(
                    Badge("Current plan", tone="green"),
                    p("3 projects · 1 GB storage", className="text-sm text-zinc-700 dark:text-zinc-300"),
                    Button("Manage", variant="secondary"),
                    gap="sm",
                ),
                description="For side projects.",
                icon="user",
            ),
            Card(
                "Team",
                Stack(
                    Badge("Recommended", tone="indigo"),
                    p("Unlimited projects · 100 GB", className="text-sm text-zinc-700 dark:text-zinc-300"),
                    Button("Upgrade", end_icon="arrow-right"),
                    gap="sm",
                ),
                description="For people who ship together.",
                icon="settings",
                highlight=True,
            ),
        ],
    )
