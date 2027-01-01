from spidder import button, component, state


@component
def Counter():
    count, set_count = state(0)
    return button(f"Clicks: {count}", on_click=lambda: set_count(count + 1))
