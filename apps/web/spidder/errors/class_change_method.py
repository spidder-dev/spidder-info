from spidder import component, state, div, p, button


class Stack:
    def __init__(self, items=None):
        self.items = list(items) if items else []

    def push(self, item):
        self.items.append(item)


@component
def Plates():
    stack, set_stack = state(Stack())

    def add():
        stack.push("plate")

    return div(p(f"{len(stack.items)} plates"), button("Add a plate", on_click=add))
