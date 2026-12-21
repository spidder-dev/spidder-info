"""Pages with a menu.

A small workspace with three pages and a menu that marks the one you are on.
Each page has its own address, so Back, Forward, reloading and sharing a link
all work, and an address that matches no page gets a page that says so.
"""

from spidder import component, location, Router, a, div, h1, header, li, main, nav, p, span, ul
from spidder.ui import Avatar, Badge, Progress

PROJECTS = [
    {"id": "apollo", "name": "Apollo", "summary": "The new onboarding flow.", "status": "On track", "tone": "green",
     "done": 7, "tasks": 10, "lead": "Ada Lovelace"},
    {"id": "beacon", "name": "Beacon", "summary": "Alerts when a deploy fails.", "status": "At risk", "tone": "amber",
     "done": 3, "tasks": 12, "lead": "Grace Hopper"},
    {"id": "compass", "name": "Compass", "summary": "Search across every workspace.", "status": "Planning", "tone": "slate",
     "done": 0, "tasks": 6, "lead": "Alan Turing"},
]

TEAM = [
    {"name": "Ada Lovelace", "role": "Engineering lead"},
    {"name": "Grace Hopper", "role": "Engineering manager"},
    {"name": "Alan Turing", "role": "Research engineer"},
    {"name": "Katherine Johnson", "role": "Data analyst"},
]

# The menu: each label and the path it goes to.
MENU = [("Overview", "/"), ("Projects", "/projects"), ("Team", "/team")]


def is_here(path: str, to: str) -> bool:
    """Whether the page at `path` belongs under the menu item for `to`: /projects/apollo is under Projects."""
    return path == to or (to != "/" and path.startswith(to + "/"))


def find(id: str):
    found = [project for project in PROJECTS if project["id"] == id]
    return found[0] if found else None


@component
def Title(text: str, sub: str):
    return div(
        className="mb-6",
        children=[
            h1(text, className="text-xl font-semibold tracking-tight text-zinc-950"),
            p(sub, className="mt-1 text-sm text-zinc-500"),
        ],
    )


@component
def Overview():
    open_tasks = sum(project["tasks"] - project["done"] for project in PROJECTS)
    return div(
        children=[
            Title("Overview", "What is moving this week."),
            div(
                className="grid grid-cols-3 gap-3",
                children=[
                    div(
                        className="rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-zinc-950/5",
                        children=[
                            p(str(value), className="text-2xl font-semibold tabular-nums text-zinc-950"),
                            p(label, className="text-xs text-zinc-500"),
                        ],
                        key=label,
                    )
                    for label, value in [("Projects", len(PROJECTS)), ("Open tasks", open_tasks), ("People", len(TEAM))]
                ],
            ),
            a("See every project →", href="/projects", className="mt-6 inline-block text-sm font-medium text-accent-ink hover:underline"),
        ]
    )


@component
def Projects():
    return div(
        children=[
            Title("Projects", f"{len(PROJECTS)} projects, newest first."),
            ul(
                className="divide-y divide-zinc-100 border-y border-zinc-100",
                children=[
                    li(
                        a(
                            href=f"/projects/{project['id']}",
                            className="flex items-center gap-3 px-1 py-3 hover:bg-zinc-50",
                            children=[
                                div(
                                    className="min-w-0 flex-1",
                                    children=[
                                        p(project["name"], className="text-sm font-medium text-zinc-900"),
                                        p(project["summary"], className="truncate text-xs text-zinc-500"),
                                    ],
                                ),
                                Badge(project["status"], tone=project["tone"]),
                            ],
                        ),
                        key=project["id"],
                    )
                    for project in PROJECTS
                ],
            ),
        ]
    )


@component
def ProjectDetail(project: dict):
    return div(
        children=[
            a("← All projects", href="/projects", className="mb-4 inline-block text-sm text-zinc-500 hover:text-zinc-900"),
            Title(project["name"], project["summary"]),
            div(
                className="flex items-center gap-3",
                children=[
                    Avatar(project["lead"], size="sm"),
                    p(f"Led by {project['lead']}", className="flex-1 text-sm text-zinc-700"),
                    Badge(project["status"], tone=project["tone"]),
                ],
            ),
            Progress(
                project["done"] * 100 / project["tasks"],
                label=f"{project['done']} of {project['tasks']} tasks done",
                className="mt-5",
            ),
        ]
    )


@component
def Project(id: str):
    # One page for every project: /projects/apollo gives it id="apollo". Projects stays marked in the menu.
    project = find(id)
    return ProjectDetail(project) if project else NotFound()


@component
def Team():
    return div(
        children=[
            Title("Team", f"{len(TEAM)} people."),
            ul(
                className="flex flex-col gap-3",
                children=[
                    li(
                        className="flex items-center gap-3",
                        children=[
                            Avatar(person["name"], size="sm"),
                            div(
                                children=[
                                    p(person["name"], className="text-sm font-medium text-zinc-900"),
                                    p(person["role"], className="text-xs text-zinc-500"),
                                ]
                            ),
                        ],
                        key=person["name"],
                    )
                    for person in TEAM
                ],
            ),
        ]
    )


@component
def NotFound():
    path, _ = location()
    return div(
        className="flex flex-col items-start",
        children=[
            p("404", className="text-sm font-semibold text-accent-ink"),
            Title("Page not found", f"Nothing lives at {path}. It may have moved, or the link has a typo."),
            a("Go to the overview", href="/", className="text-sm font-medium text-accent-ink hover:underline"),
        ],
    )


@component
def MenuLink(label: str, to: str):
    path, _ = location()
    here = is_here(path, to)
    return a(
        label,
        href=to,
        # aria-current tells screen readers which link is the page they are on, as the style tells everyone else.
        aria_current="page" if here else None,
        className="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors "
        + ("bg-zinc-900 text-white" if here else "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"),
    )


@component
def App():
    path, _ = location()
    section = [label for label, to in MENU if is_here(path, to)]
    return div(
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-950/10",
        children=[
            header(
                className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-zinc-100 px-5 py-3",
                children=[
                    a(
                        href="/",
                        className="flex items-center gap-2 text-sm font-semibold text-zinc-950",
                        children=[span(className="size-5 rounded-md bg-linear-to-br from-sky-400 to-indigo-600"), span("Orbit")],
                    ),
                    nav(
                        aria_label="Main",
                        children=[
                            ul(
                                className="flex gap-1",
                                children=[li(MenuLink(label, to), key=to) for label, to in MENU],
                            )
                        ],
                    ),
                ],
            ),
            main(
                className="min-h-80 px-5 py-6",
                children=[
                    Router(
                        {
                            "/": Overview,
                            "/projects": Projects,
                            "/projects/<id>": Project,
                            "/team": Team,
                        },
                        not_found=NotFound,
                    ),
                ],
            ),
            # Read out when the page changes: the menu link keeps the focus, so a screen reader hears where it went.
            p(f"{section[0] if section else 'Page not found'} page", aria_live="polite", className="sr-only"),
        ],
    )
