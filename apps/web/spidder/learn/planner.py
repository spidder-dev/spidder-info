import uuid
from collections import deque
from datetime import date, datetime, timezone
from functools import partial
from typing import NamedTuple
from zoneinfo import ZoneInfo

from spidder import component, state, div, p, button, input, select, option, ul, li, span

ZONES = [
    "America/Los_Angeles",
    "America/New_York",
    "Europe/London",
    "Europe/Paris",
    "Asia/Kolkata",
    "Asia/Tokyo",
    "Australia/Sydney",
]

# Three days on different sides of the clock changes.
DAYS = [date(2025, 3, 14), date(2025, 4, 1), date(2025, 11, 4)]


class Slot(NamedTuple):
    city: str
    time: str
    name: str
    offset: str
    awake: bool


def slot(start, key):
    """Where one city's clock is when the meeting starts."""
    local = start.astimezone(ZoneInfo(key))
    city = key.split("/")[-1].replace("_", " ")
    return Slot(city, f"{local:%H:%M}", f"{local:%Z}", f"{local:%z}", 8 <= local.hour < 20)


def remember(recent, hour):
    """The last three hours picked, the newest last."""
    kept = deque(recent, maxlen=3)
    kept.append(hour)
    return list(kept)


def city_id(key):
    """The same id for the same city, every time: a UUID made from its name."""
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"https://www.iana.org/time-zones/{key}"))


@component
def Planner():
    day, set_day = state(0)
    hour, set_hour = state(15)
    recent, set_recent = state([])
    keys, set_keys = state(["America/New_York", "Europe/London", "Europe/Paris", "Asia/Kolkata"])
    adding, set_adding = state("Asia/Tokyo")

    start = datetime(DAYS[day].year, DAYS[day].month, DAYS[day].day, hour, tzinfo=timezone.utc)
    slots = [(city_id(key), slot(start, key)) for key in keys]
    awake = sum([1 for _, s in slots if s.awake])
    others = [key for key in ZONES if key not in keys]

    def pick(new_hour):
        set_hour(new_hour)
        set_recent(remember(recent, new_hour))

    def add():
        if adding in others:
            set_keys(keys + [adding])

    return div(
        className="flex w-[32rem] max-w-full flex-col gap-4 text-sm",
        children=[
            div(
                className="flex flex-wrap gap-2",
                children=[
                    button(
                        f"{d:%a %d %b %Y}",
                        on_click=partial(set_day, i),
                        aria_pressed="true" if i == day else "false",
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200 aria-pressed:border-red-500 aria-pressed:bg-red-600/20",
                        key=str(i),
                    )
                    for i, d in enumerate(DAYS)
                ],
            ),
            div(
                className="flex items-center gap-3",
                children=[
                    input(
                        type="range",
                        min="0",
                        max="23",
                        value=str(hour),
                        on_change=lambda v: pick(int(v)),
                        aria_label="Hour, UTC",
                        className="flex-1 accent-red-600",
                    ),
                    span(f"{hour:02d}:00 UTC", className="w-20 font-mono text-white"),
                ],
            ),
            div(
                className="flex flex-wrap items-center gap-2 text-zinc-400",
                children=[
                    span("Try"),
                    button("08:00", on_click=partial(pick, 8), className="rounded-md border border-white/15 px-2 py-1 font-mono text-zinc-200"),
                    button("13:00", on_click=partial(pick, 13), className="rounded-md border border-white/15 px-2 py-1 font-mono text-zinc-200"),
                    button("22:00", on_click=partial(pick, 22), className="rounded-md border border-white/15 px-2 py-1 font-mono text-zinc-200"),
                    span(f"· last picked: {', '.join([f'{h:02d}:00' for h in recent]) or 'none yet'}"),
                ],
            ),
            ul(
                className="divide-y divide-white/10",
                children=[
                    li(
                        className="flex items-center gap-3 py-2",
                        children=[
                            span("●" if s.awake else "○", className="text-red-500" if s.awake else "text-zinc-600"),
                            span(s.city, className="flex-1 text-white"),
                            span(s.time, className="font-mono text-white"),
                            span(f"{s.name} {s.offset}", className="w-28 font-mono text-zinc-500"),
                            button(
                                "×",
                                aria_label=f"Remove {s.city}",
                                on_click=lambda: set_keys([k for k in keys if city_id(k) != id]),
                                className="size-7 rounded-md border border-white/15 text-white hover:bg-white/10",
                            ),
                        ],
                        key=id,
                    )
                    for id, s in slots
                ],
            ),
            p(f"{awake} of {len(slots)} cities are between 08:00 and 20:00.", className="text-zinc-300"),
            div(
                className="flex gap-2",
                children=[
                    select(
                        value=adding,
                        on_change=set_adding,
                        aria_label="City to add",
                        className="rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-white",
                        children=[option(key, value=key, key=key) for key in ZONES],
                    ),
                    button("Add", on_click=add, className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white"),
                ],
            ),
        ],
    )
