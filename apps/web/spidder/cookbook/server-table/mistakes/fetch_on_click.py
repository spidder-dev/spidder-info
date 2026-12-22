from spidder import component, fetch, state, button, div, p


@component
def Invoices():
    sort, set_sort = state("-issued")

    def sort_by(column: str):
        set_sort(column)
        answer, loading, error = fetch(f"/api/invoices?sort={column}&page=1")

    return div([
        button("Amount", on_click=lambda: sort_by("amount")),
        p(f"Sorted by {sort}"),
    ])
