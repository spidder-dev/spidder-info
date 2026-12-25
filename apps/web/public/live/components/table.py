from spidder import component, state, div
from spidder.ui import Button, Stack, Switch, Table

PEOPLE = [
    {"id": 1, "name": "Ada Lovelace", "role": "Engineer", "status": "Active", "age": 36},
    {"id": 2, "name": "Grace Hopper", "role": "Admiral", "status": "Away", "age": 45},
    {"id": 3, "name": "Linus Torvalds", "role": "Engineer", "status": "Active", "age": 36},
    {"id": 4, "name": "Margaret Hamilton", "role": "Director", "status": "Offline", "age": None},
    {"id": 5, "name": "Alan Turing", "role": "Researcher", "status": "Away", "age": 41},
    {"id": 6, "name": "Katherine Johnson", "role": "Mathematician", "status": "Active", "age": 52},
    {"id": 7, "name": "Barbara Liskov", "role": "Professor", "status": "Offline", "age": 48},
]

COLUMNS = [
    {"key": "name", "label": "Name", "avatar": True},
    {"key": "role", "label": "Role", "sortable": False},
    {"key": "status", "label": "Status", "badge": {"Active": "green", "Away": "amber"}},
    {"key": "age", "label": "Age", "align": "right"},
    {"key": "actions", "label": "", "sortable": False},
]


@component
def TableDemo():
    people, set_people = state(PEOPLE)
    striped, set_striped = state(False)

    return div(
        className="flex w-[38rem] max-w-full flex-col gap-4",
        children=[
            Table(
                COLUMNS,
                people,
                empty="Nobody here",
                label="Team",
                striped=striped,
                page_size=5,
                # Your own elements in a cell; None keeps the table's own.
                cell=lambda row, key: Button(
                    "Remove",
                    variant="ghost",
                    size="sm",
                    on_click=lambda: set_people([p for p in people if p["id"] != row["id"]]),
                )
                if key == "actions"
                else None,
            ),
            Stack(
                horizontal=True,
                justify="between",
                children=[
                    Switch(striped, on_change=set_striped, label="Striped"),
                    Button("Clear rows", variant="secondary", size="sm", on_click=lambda: set_people([]))
                    if people
                    else Button("Bring them back", variant="secondary", size="sm", on_click=lambda: set_people(PEOPLE)),
                ],
            ),
        ],
    )
