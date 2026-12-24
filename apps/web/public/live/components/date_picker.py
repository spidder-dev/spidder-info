from spidder import component, state, div, p
from spidder.ui import DatePicker


@component
def DatePickerDemo():
    due, set_due = state("")
    trip, set_trip = state("2026-12-24")

    return div(
        className="flex min-h-[26rem] w-full max-w-2xl flex-wrap items-start justify-center gap-10",
        children=[
            div(
                className="flex flex-col gap-2",
                children=[
                    DatePicker(due, on_change=set_due, label="Due date"),
                    p(f"Due {due}." if due else "No due date yet.", className="text-sm text-zinc-500 dark:text-zinc-400"),
                ],
            ),
            div(
                className="flex flex-col gap-2",
                children=[
                    DatePicker(
                        trip,
                        on_change=set_trip,
                        label="Check-in",
                        min="2026-12-10",
                        max="2027-03-31",
                        monday_first=True,
                        variant="inline",
                    ),
                    p(f"Check-in on {trip}.", className="text-sm text-zinc-500 dark:text-zinc-400"),
                ],
            ),
        ],
    )
