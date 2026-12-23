from spidder import component, state, div, p
from spidder.ui import Button, Table, TableCell

TEAM = [
    {"id": 1, "name": "Ada Lovelace", "role": "Engineer", "status": "Active"},
    {"id": 2, "name": "Grace Hopper", "role": "Admiral", "status": "Away"},
    {"id": 3, "name": "Alan Turing", "role": "Researcher", "status": "Active"},
]

STATUS = {"key": "status", "label": "Status", "badge": {"Active": "green", "Away": "amber"}}

COLUMNS = [
    {"key": "name", "label": "Name", "avatar": True},
    {"key": "role", "label": "Role"},
    STATUS,
    {"key": "actions", "label": "", "sortable": False},
]


@component
def Team():
    team, set_team = state(TEAM)
    return div(
        Table(
            COLUMNS,
            team,
            empty="Everyone has gone home",
            # row is the row's dict, key the column's "key". Return elements
            # for that cell, or None to keep the table's own.
            cell=lambda row, key: Button(
                "Remove",
                variant="ghost",
                size="sm",
                on_click=lambda: set_team([m for m in team if m["id"] != row["id"]]),
            )
            if key == "actions"
            else div(
                TableCell(STATUS, row),
                Button("Swap", variant="ghost", size="sm", on_click=lambda: set_team([
                    {**m, "status": "Away" if m["status"] == "Active" else "Active"} if m["id"] == row["id"] else m
                    for m in team
                ])),
                className="flex items-center gap-2",
            )
            if key == "status"
            else None,
        ),
        p(f"{len(team)} of {len(TEAM)} people", className="text-sm text-zinc-500"),
        Button("Bring everyone back", variant="secondary", size="sm", on_click=lambda: set_team(TEAM))
        if len(team) < len(TEAM)
        else None,
        className="flex w-[36rem] max-w-full flex-col gap-3 text-zinc-900",
    )
