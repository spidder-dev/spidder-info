from spidder import component, state, div, p
from spidder.ui import Pagination


@component
def PaginationDemo():
    page, set_page = state(5)
    results, set_results = state(1)

    return div(
        className="flex flex-col items-center gap-8",
        children=[
            Pagination(page, 12, on_change=set_page),
            p(f"Showing page {page} of 12", className="text-sm text-zinc-500 dark:text-zinc-400"),
            Pagination(results, 4, on_change=set_results, variant="simple", label="Results"),
        ],
    )
