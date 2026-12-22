from typing import Callable

from spidder import component, every, state, div, p

SESSION = 90


@component
def Session(on_time_out: Callable[[], None]):
    left, set_left = state(SESSION)

    def tick():
        if left <= 1:
            on_time_out()
        else:
            set_left(left - 1)

    every(1, tick)
    return div(children=[p(f"Signs out in {left} seconds")])
