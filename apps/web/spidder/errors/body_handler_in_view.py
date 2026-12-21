from spidder import component, state, div, p, button


@component
def Counter():
    count, set_count = state(0)

    def add():
        set_count(count + 1)

    return div(p(f"Count: {count}"), button("Add", on_click=add), p(add()))
