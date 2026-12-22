from statistics import mean

from spidder import component, state, div, p, button, input, label, span, table, thead, tbody, tr, th, td
from spidder import svg, g, path, line, text, title

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
WEEKS = {
    "This week": [20, 35, 0, 45, 30, 60, 25],
    "Last week": [15, 10, 30, 25, 40, 20, 50],
    "Two weeks ago": [5, 0, 10, 15, 0, 35, 30],
}

# The drawing's own units: the browser scales the whole picture to fit.
WIDTH = 420
HEIGHT = 220
LEFT = 36
RIGHT = 40
BOTTOM = 24
TOP = 12
BAR = 30
RADIUS = 4


def nice_top(value):
    """The axis's top: the next multiple of 15 at or above the largest value."""
    return max(15, (value + 14) // 15 * 15)


def bar_path(x, y_top, y_base):
    """A bar with rounded top corners and a square foot on the baseline."""
    r = min(RADIUS, (y_base - y_top) / 2)
    return (
        f"M{x:.1f},{y_base:.1f} V{y_top + r:.1f} Q{x:.1f},{y_top:.1f} {x + r:.1f},{y_top:.1f} "
        f"H{x + BAR - r:.1f} Q{x + BAR:.1f},{y_top:.1f} {x + BAR:.1f},{y_top + r:.1f} V{y_base:.1f} Z"
    )


@component
def ReadingChart():
    week, set_week = state("This week")
    goal, set_goal = state(30)
    as_table, set_as_table = state(False)

    minutes = WEEKS[week]
    top = nice_top(max(max(minutes), goal))
    ticks = [top * i // 3 for i in range(4)]
    plot_height = HEIGHT - TOP - BOTTOM
    step = (WIDTH - LEFT - RIGHT) / len(DAYS)

    # Where a value goes, in the drawing's units, rounded: attributes take numbers.
    def y(value):
        return round(HEIGHT - BOTTOM - value / top * plot_height, 1)

    def x(i):
        return round(LEFT + i * step + (step - BAR) / 2, 1)

    met = len([m for m in minutes if m >= goal])
    best = max(range(len(DAYS)), key=lambda i: minutes[i])
    summary = f"{week}: {sum(minutes)} minutes in all, {mean(minutes):.0f} a day on average, the goal of {goal} met on {met} of 7 days"

    return div(
        className="flex w-[30rem] max-w-full flex-col gap-4 text-sm",
        children=[
            div(
                className="flex flex-wrap gap-2",
                children=[
                    button(
                        name,
                        on_click=lambda: set_week(name),
                        aria_pressed="true" if name == week else "false",
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200 aria-pressed:border-red-500 aria-pressed:bg-red-600/20",
                        key=name,
                    )
                    for name in WEEKS
                ],
            ),
            svg(
                view_box=f"0 0 {WIDTH} {HEIGHT}",
                role="img",
                aria_label=summary,
                className="w-full overflow-visible",
                children=[
                    # The grid and its labels: quiet, so the bars stand out.
                    g(
                        [
                            g(
                                [
                                    line(x1=LEFT, x2=WIDTH - RIGHT, y1=y(t), y2=y(t), className="stroke-white/10"),
                                    text(str(t), x=LEFT - 8, y=y(t) + 4, text_anchor="end", className="fill-zinc-500 text-[11px]"),
                                ],
                                key=str(t),
                            )
                            for t in ticks
                        ]
                    ),
                    # One bar per day, red where the goal was met.
                    g(
                        [
                            path(
                                d=bar_path(x(i), y(m), y(0)),
                                className="fill-red-500" if m >= goal else "fill-zinc-600",
                                children=[title(f"{DAYS[i]}: {m} minutes")],
                                key=DAYS[i],
                            )
                            for i, m in enumerate(minutes)
                            if m > 0
                        ]
                    ),
                    # The best day's value, written on it: one label, not seven.
                    text(
                        f"{minutes[best]}",
                        x=x(best) + BAR / 2,
                        y=y(minutes[best]) - 6,
                        text_anchor="middle",
                        className="fill-white text-[11px] font-medium",
                    ),
                    # The goal, as a dashed line across, named in its own margin.
                    line(
                        x1=LEFT,
                        x2=WIDTH - RIGHT,
                        y1=y(goal),
                        y2=y(goal),
                        stroke_dasharray="4 4",
                        className="stroke-white/60",
                    ),
                    text("goal", x=WIDTH - RIGHT + 6, y=y(goal) + 4, className="fill-zinc-300 text-[11px]"),
                    g(
                        [
                            text(day, x=x(i) + BAR / 2, y=HEIGHT - 6, text_anchor="middle", className="fill-zinc-400 text-[11px]", key=day)
                            for i, day in enumerate(DAYS)
                        ]
                    ),
                ],
            ),
            label(
                className="flex items-center gap-3 text-zinc-300",
                children=[
                    span("Goal"),
                    input(
                        type="range",
                        min="5",
                        max="60",
                        step="5",
                        value=str(goal),
                        on_input=lambda v: set_goal(int(v)),
                        className="flex-1 accent-red-600",
                    ),
                    span(f"{goal} min", className="w-14 font-mono text-white"),
                ],
            ),
            p(f"Goal met on {met} of 7 days · {mean(minutes):.0f} minutes a day on average", className="text-zinc-300"),
            button(
                "Hide the numbers" if as_table else "Show the numbers",
                on_click=lambda: set_as_table(not as_table),
                aria_expanded="true" if as_table else "false",
                className="self-start rounded-lg border border-white/15 px-3 py-1.5 text-xs text-zinc-300",
            ),
            table(
                className="w-full text-left font-mono text-zinc-300",
                children=[
                    thead(tr(th("Day"), th("Minutes"), th("Goal met"))),
                    tbody([tr(td(day), td(str(m)), td("yes" if m >= goal else "no"), key=day) for day, m in zip(DAYS, minutes)]),
                ],
            )
            if as_table
            else None,
        ],
    )
