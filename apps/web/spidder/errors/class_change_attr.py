from spidder import component, state, div, p, button


class Counter:
    def __init__(self):
        self.count = 0


@component
def Clicks():
    counter, set_counter = state(Counter())

    def click():
        counter.count += 1

    return div(p(str(counter.count)), button("Click", on_click=click))
