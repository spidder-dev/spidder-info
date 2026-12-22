from spidder import component, fetch, state, div, p


@component
def Invoices():
    sort, set_sort = state("-issued")
    page, set_page = state(1)
    answer, loading, error = fetch("/api/invoices", params={"sort": sort, "page": page})
    return div([p(f"{len(answer['rows'])} invoices") if answer else p("Loading…")])
