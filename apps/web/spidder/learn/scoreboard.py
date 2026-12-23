from typing import Callable
from spidder import component, state, Element, div, h2, p, ul, li, span, button

PLAYERS = [
    {"id": 1, "name": "Ada", "score": 4, "playing": True},
    {"id": 2, "name": "Grace", "score": 7, "playing": True},
    {"id": 3, "name": "Alan", "score": 2, "playing": False},
]


@component
def Scoreboard(players: list, action: Callable[[dict], Element] = None):
    # Knows how to show a row, not what you can do with one: the caller's
    # `action` lambda builds the end of each row. None gives the board's own.
    return ul(
        [
            li(
                span(player["name"], className="flex-1 font-medium"),
                span(f"{player['score']} pts", className="w-14 text-right font-mono text-sm"),
                div(
                    action(player) or span("resting", className="text-sm text-zinc-500")
                    if action
                    else span("resting", className="text-sm text-zinc-500"),
                    className="flex w-36 justify-end gap-2",
                ),
                className="flex items-center gap-4 rounded-lg border border-white/10 px-3 py-2",
                key=player["id"],
            )
            for player in players
        ],
        className="flex flex-col gap-2",
    )


@component
def Game():
    players, set_players = state(PLAYERS)
    return div(
        h2("Scoreboard", className="mb-3 text-lg font-semibold"),
        Scoreboard(
            players,
            action=lambda player: div(
                button("+1", on_click=lambda: set_players(
                    [{**x, "score": x["score"] + 1} if x["id"] == player["id"] else x for x in players]),
                    className="rounded-md bg-red-600 px-2.5 py-1 text-sm text-white"),
                button("Rest", on_click=lambda: set_players(
                    [{**x, "playing": False} if x["id"] == player["id"] else x for x in players]),
                    className="rounded-md border border-white/15 px-2.5 py-1 text-sm"),
                className="flex gap-2",
            )
            if player["playing"]
            else None,
        ),
        button("Everyone plays", on_click=lambda: set_players([{**x, "playing": True} for x in players]),
               className="mt-3 text-sm text-red-400 underline"),
        p(f"Total: {sum([x['score'] for x in players])} pts", className="mt-2 text-sm text-zinc-400"),
    )
